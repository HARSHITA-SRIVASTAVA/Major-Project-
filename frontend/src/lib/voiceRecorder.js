/**
 * Voice capture helpers for the MindBloom check-in flow.
 *
 * The Flask backend (services/voice_transcriber.py) decodes uploads with
 * `soundfile`/libsndfile, which only understands WAV/FLAC/OGG — it cannot read
 * the `webm/opus` (Chrome/Firefox) or `mp4/aac` (Safari) blobs that
 * MediaRecorder produces. So every recording is decoded in the browser and
 * re-encoded to 16 kHz mono 16-bit PCM WAV before upload, which is exactly
 * what Whisper expects.
 */

/** Whisper's native sample rate. */
export const TARGET_SAMPLE_RATE = 16000;

/** Hard cap so a forgotten mic can never record forever. */
export const MAX_RECORD_SECONDS = 60;

/**
 * Encodes raw mono Float32 samples as a 16-bit PCM WAV Blob.
 * @param {Float32Array} samples
 * @param {number} sampleRate
 * @returns {Blob} audio/wav
 */
export function encodeWav(samples, sampleRate = TARGET_SAMPLE_RATE) {
  const bytesPerSample = 2;
  const buffer = new ArrayBuffer(44 + samples.length * bytesPerSample);
  const view = new DataView(buffer);

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples.length * bytesPerSample, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);                       // PCM chunk size
  view.setUint16(20, 1, true);                        // format = PCM
  view.setUint16(22, 1, true);                        // channels = mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true);
  view.setUint16(32, bytesPerSample, true);           // block align
  view.setUint16(34, 16, true);                       // bits per sample
  writeString(36, "data");
  view.setUint32(40, samples.length * bytesPerSample, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += bytesPerSample;
  }

  return new Blob([view], { type: "audio/wav" });
}

/**
 * Converts any browser recording container (webm/opus, mp4/aac, ogg) into the
 * 16 kHz mono 16-bit PCM WAV that the Whisper backend expects.
 *
 * Decoding uses the Web Audio API and resampling uses OfflineAudioContext, so
 * we reuse the browser's own high-quality resampler instead of a naive one.
 *
 * @param {Blob} blob - raw recording from MediaRecorder
 * @returns {Promise<{ blob: Blob, duration: number }>} WAV blob + duration in seconds
 */
export async function normaliseToWav(blob) {
  if (!blob || blob.size === 0) {
    throw new Error("No audio was captured. Please try recording again.");
  }

  const arrayBuffer = await blob.arrayBuffer();

  // A throwaway context is used purely to decode the compressed container.
  const DecodeCtx = window.AudioContext || window.webkitAudioContext;
  const decodeCtx = new DecodeCtx();
  let decoded;
  try {
    decoded = await decodeCtx.decodeAudioData(arrayBuffer);
  } catch {
    throw new Error("Your browser could not decode the recording. Please try again.");
  } finally {
    decodeCtx.close().catch(() => {});
  }

  if (!decoded || decoded.duration < 0.2) {
    throw new Error("That recording was too short to analyse. Hold on a little longer.");
  }

  // Downmix to mono and resample to 16 kHz in a single offline render.
  const frameCount = Math.max(1, Math.ceil(decoded.duration * TARGET_SAMPLE_RATE));
  const offline = new OfflineAudioContext(1, frameCount, TARGET_SAMPLE_RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();

  const rendered = await offline.startRendering();
  const samples = rendered.getChannelData(0);

  // Reject near-silent audio BEFORE it reaches Whisper. Whisper has no silence
  // guard and will happily invent text ("1.5% 2.5% ...") for near-empty input,
  // which is far more confusing than an honest "we could not hear anything".
  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const v = samples[i];
    sumSq += v * v;
    const a = v < 0 ? -v : v;
    if (a > peak) peak = a;
  }
  const rms = Math.sqrt(sumSq / (samples.length || 1));

  // RMS floor sits well below quiet speech (which measured ~0.003+) but above
  // a silent room (~0.0005), so genuine speech always passes.
  if (rms < 0.0015 || peak < 0.01) {
    throw new Error(
      "We could not hear anything on that recording. Please check that your microphone " +
      "is unmuted and selected as the input device, then try again."
    );
  }

  return {
    blob: encodeWav(samples, TARGET_SAMPLE_RATE),
    duration: decoded.duration,
    rms,
    peak,
  };
}

/** Formats elapsed seconds as mm:ss for the recording timer. */
export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Microphone recorder with a live level meter.
 *
 * `onLevel` is driven by an AnalyserNode so the UI can show a real waveform, and
 * `onAutoStop` fires at MAX_RECORD_SECONDS so a forgotten mic always releases.
 */
export function createAudioRecorder({ onLevel, onAutoStop } = {}) {
  let stream = null;
  let context = null;
  let mediaRecorder = null;
  let analyser = null;
  let rafId = null;
  let autoStopTimer = null;
  let chunks = [];
  let stopped = false;
  let startedAt = 0;

  const teardown = () => {
    if (rafId) cancelAnimationFrame(rafId);
    if (autoStopTimer) clearTimeout(autoStopTimer);
    rafId = null;
    autoStopTimer = null;
    // Teardown runs on both the success and failure paths, so these are
    // best-effort: a node or track that is already gone must not throw.
    try { analyser?.disconnect(); } catch { /* already disconnected */ }
    try { stream?.getTracks().forEach((t) => t.stop()); } catch { /* track already ended */ }
    if (context && context.state !== "closed") context.close().catch(() => {});
    analyser = null;
    stream = null;
    context = null;
    mediaRecorder = null;
  };

  /** Polls the analyser and reports a 0..1 RMS volume. */
  const meter = () => {
    if (!analyser) return;
    const data = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
    // Speech RMS is small, so boost it to make the bars visibly react.
    const rms = Math.sqrt(sum / data.length);
    onLevel?.(Math.min(1, rms * 6));
    rafId = requestAnimationFrame(meter);
  };

  return {
    /** Requests the mic and begins recording. Resolves with a stop() handle. */
    async start() {
      if (typeof MediaRecorder === "undefined") {
        throw new Error("This browser does not support audio recording.");
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Microphone access needs a secure (https) or localhost address.");
      }

      try {
        // Voice-call DSP (echo cancellation / noise suppression) is designed for
        // far-end speakers, not dictation. On a laptop mic it can gate the
        // user's own voice almost to silence, which makes Whisper hallucinate.
        // Auto gain control IS kept, because it rescues quiet microphones.
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: true,
          },
        });
      } catch (err) {
        if (err?.name === "NotAllowedError" || err?.name === "SecurityError") {
          throw new Error("Microphone access was blocked. Allow it in your browser's site settings and try again.");
        }
        if (err?.name === "NotFoundError") {
          throw new Error("No microphone was found on this device.");
        }
        throw new Error("Could not start the microphone. Please try again.");
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      context = new AudioCtx();
      if (context.state === "suspended") await context.resume();

      analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(stream).connect(analyser);

      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
        "audio/mp4",
      ].find((t) => MediaRecorder.isTypeSupported(t));

      try {
        mediaRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      } catch {
        teardown();
        throw new Error("This browser could not initialise the audio recorder.");
      }

      chunks = [];
      stopped = false;
      startedAt = performance.now();

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const finished = new Promise((resolve) => {
        mediaRecorder.onstop = resolve;
      });

      mediaRecorder.start(250); // timeslice keeps chunks flowing
      autoStopTimer = setTimeout(() => {
        if (!stopped) onAutoStop?.();
      }, MAX_RECORD_SECONDS * 1000);
      meter();

      const stop = async () => {
        if (stopped) return { blob: null, duration: 0 };
        stopped = true;
        const elapsed = (performance.now() - startedAt) / 1000;

        // stop() throws only if the recorder was never started; ignore that.
        try { mediaRecorder.stop(); } catch { /* already stopped */ }
        await finished;
        teardown();

        const raw = new Blob(chunks, { type: mimeType || "audio/webm" });
        const normalised = await normaliseToWav(raw);
        return { blob: normalised.blob, duration: normalised.duration || elapsed };
      };

      return { stop };
    },
  };
}
