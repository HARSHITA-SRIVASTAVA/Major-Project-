import { useState, useRef, useEffect, useCallback } from "react";
import { C } from "../theme";
import { createAudioRecorder, formatDuration, MAX_RECORD_SECONDS } from "../lib/voiceRecorder";

/**
 * Microphone capture UI for the Daily Check-in.
 *
 * Renders one large record button that reflects its own state
 * (idle → recording → processing), with a live waveform fed by an AnalyserNode
 * and an elapsed-time ring. On completion it hands a 16 kHz mono WAV Blob to
 * `onCapture`; the parent owns the upload and the analysis UI.
 *
 * All styling reuses the MindBloom palette so it sits inside the existing design.
 */

const BAR_COUNT = 32;

export default function VoiceRecorder({ onCapture, disabled = false }) {
  const [status, setStatus] = useState("idle"); // idle | recording | processing
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState(null);
  const [levels, setLevels] = useState(() => new Array(BAR_COUNT).fill(0));
  const [peakLevel, setPeakLevel] = useState(0);

  const stopRef = useRef(null);
  const levelRef = useRef(0);
  const timerRef = useRef(null);
  const rafRef = useRef(null);
  const mountedRef = useRef(true);
  const finishRef = useRef(null);

  useEffect(() => () => {
    mountedRef.current = false;
    if (timerRef.current) clearInterval(timerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  }, []);

  /**
   * The recorder pushes RMS into levelRef from its own rAF loop; this separate
   * loop animates the bars so the recorder module stays free of React.
   * The loop is held in a ref so it can reschedule itself.
   */
  const loopRef = useRef(null);
  useEffect(() => {
    loopRef.current = () => {
      if (!mountedRef.current) return;
      const peak = levelRef.current;
      // Track the loudest level so the user can see at a glance whether the
      // microphone is actually hearing anything.
      setPeakLevel(p => Math.max(peak, p * 0.97));
      setLevels(prev => {
        const now = performance.now();
        const next = new Array(BAR_COUNT);
        for (let i = 0; i < BAR_COUNT; i++) {
          // Centre-weighted so the middle of the waveform reacts most.
          const weight = 1 - Math.abs(i - (BAR_COUNT - 1) / 2) / BAR_COUNT;
          const jitter = 0.55 + 0.45 * Math.sin(i * 1.7 + now / 140);
          next[i] = Math.max(0.04, peak * weight * jitter);
        }
        prev.push(next[0]);
        prev.shift();
        return prev;
      });
      rafRef.current = requestAnimationFrame(loopRef.current);
    };
  }, []);

  const finish = useCallback(async () => {
    const stop = stopRef.current;
    stopRef.current = null;
    if (timerRef.current) clearInterval(timerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (!stop) return;

    try {
      setStatus("processing");
      const { blob, duration } = await stop();
      if (blob) await onCapture(blob, duration);
      if (mountedRef.current) {
        setStatus("idle");
        setElapsed(0);
        setPeakLevel(0);
        setLevels(new Array(BAR_COUNT).fill(0));
      }
    } catch (err) {
      console.error("Voice capture error:", err);
      if (mountedRef.current) {
        setStatus("idle");
        setElapsed(0);
        setPeakLevel(0);
        setError(err.message || "Could not process that recording. Please try again.");
      }
    }
  }, [onCapture]);

  // finishRef lets the recorder's auto-stop timer reach the latest finish().
  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  const start = useCallback(async () => {
    if (status !== "idle") return;
    setError(null);
    try {
      const recorder = createAudioRecorder({
        onLevel: (v) => { levelRef.current = v; },
        onAutoStop: () => { finishRef.current?.(); },
      });
      const handle = await recorder.start();
      stopRef.current = handle.stop;
      setStatus("recording");
      setElapsed(0);
      const startedAt = Date.now();
      timerRef.current = setInterval(() => {
        if (mountedRef.current) setElapsed((Date.now() - startedAt) / 1000);
      }, 200);
      rafRef.current = requestAnimationFrame(loopRef.current);
    } catch (err) {
      console.error("Microphone error:", err);
      setError(err.message || "Could not access the microphone.");
    }
  }, [status]);

  const handleToggle = () => {
    if (status === "recording") finish();
    else if (status === "idle") start();
  };

  const progress = Math.min(1, elapsed / MAX_RECORD_SECONDS);
  const isRecording = status === "recording";
  const isProcessing = status === "processing";
  const RING_R = 60;
  const RING_C = 2 * Math.PI * RING_R;

  return (
    <div>
      {/* Record button with pulse halos + elapsed-time ring */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "0.5rem 0 1rem" }}>
        <div style={{ position: "relative", width: 128, height: 128, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {isRecording && (
            <>
              <div style={{
                position: "absolute", inset: 0, borderRadius: "50%",
                background: C.blush, opacity: 0.5, animation: "mbPulse 1.8s ease-out infinite",
              }} />
              <div style={{
                position: "absolute", inset: 12, borderRadius: "50%",
                background: C.peach, opacity: 0.45, animation: "mbPulse 1.8s ease-out 0.6s infinite",
              }} />
            </>
          )}

          {/* Elapsed-time progress ring */}
          <svg
            viewBox="0 0 128 128"
            style={{ position: "absolute", inset: 0, width: 128, height: 128, transform: "rotate(-90deg)" }}
            aria-hidden="true"
          >
            <circle cx="64" cy="64" r={RING_R} fill="none" stroke={C.border} strokeWidth="3" />
            {isRecording && (
              <circle
                cx="64" cy="64" r={RING_R} fill="none" stroke={C.blushDark} strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={RING_C}
                strokeDashoffset={RING_C * (1 - progress)}
                style={{ transition: "stroke-dashoffset 0.25s linear" }}
              />
            )}
          </svg>

          <button
            type="button"
            onClick={handleToggle}
            disabled={disabled || isProcessing}
            aria-label={isRecording ? "Stop recording" : "Start recording"}
            style={{
              position: "relative", width: 96, height: 96, borderRadius: "50%",
              border: "none", cursor: disabled || isProcessing ? "not-allowed" : "pointer",
              background: isRecording ? C.blushDark : C.lavender,
              color: isRecording ? C.white : C.lavenderDark,
              fontSize: 34, display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: `0 6px 20px ${C.shadow}`,
              opacity: disabled ? 0.6 : 1,
              transition: "all 0.25s",
              transform: isRecording ? "scale(0.96)" : "scale(1)",
            }}
          >
            {isProcessing ? "⏳" : isRecording ? "⏹" : "🎙️"}
          </button>
        </div>

        {/* Status line */}
        <p style={{
          fontFamily: "'Lora', serif", fontStyle: "italic", fontSize: 16,
          color: C.text, margin: "1rem 0 4px", textAlign: "center",
        }}>
          {isProcessing
            ? "Analysing your voice…"
            : isRecording
              ? "Listening… speak naturally"
              : "Tap the mic and tell us how you're feeling"}
        </p>
        <p style={{ fontSize: 12, color: C.textMuted, margin: 0, textAlign: "center" }}>
          {isRecording
            ? `${formatDuration(elapsed)} · max ${MAX_RECORD_SECONDS}s`
            : isProcessing
              ? "Transcribing with Whisper and detecting emotion"
              : "Your recording stays on your device until you submit it"}
        </p>
      </div>

      {/* Live waveform + input level meter */}
      {isRecording && (
        <>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 3, height: 48, marginBottom: "0.6rem" }} aria-hidden="true">
            {levels.map((v, i) => (
            <div
              key={i}
              style={{
                width: 3, borderRadius: 2, minHeight: 3,
                height: Math.max(3, v * 44),
                background: C.lavenderMid,
                transition: "height 0.08s ease-out",
              }}
            />
          ))}
          </div>

          {/* Input level bar — makes a silent/muted mic obvious immediately */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, marginBottom: "1rem" }}>
            <span style={{ fontSize: 10, color: C.textLight }}>MIC</span>
            <div style={{ width: 160, height: 6, borderRadius: 3, background: C.cream, border: `1px solid ${C.border}`, overflow: "hidden" }}>
              <div style={{
                width: `${Math.min(100, peakLevel * 100)}%`,
                height: "100%",
                borderRadius: 3,
                background: peakLevel > 0.02 ? C.sageDark : C.blushDark,
                transition: "width 0.1s linear",
              }} />
            </div>
            {peakLevel < 0.02 && (
              <span style={{ fontSize: 10, color: C.blushDark }}>No sound detected — speak louder or check your mic</span>
            )}
          </div>
        </>
      )}

      {error && (
        <div style={{
          background: C.blush, border: `1px solid ${C.blushMid}`, borderRadius: 12,
          padding: "10px 14px", marginBottom: "1rem",
          display: "flex", alignItems: "flex-start", gap: 8,
        }}>
          <span style={{ fontSize: 14 }}>⚠️</span>
          <p style={{ fontSize: 12, color: C.blushDark, margin: 0, lineHeight: 1.5 }}>{error}</p>
        </div>
      )}
    </div>
  );
}
