"""
Whisper-based speech-to-text service for MindBloom.

Loads the Whisper model once at import time and reuses it
across all requests. No ffmpeg required (uses soundfile for .wav).

Exposes:
    transcribe_audio(audio_path: str) -> str
"""

import numpy as np
import soundfile as sf
import whisper


# ── Load model once at module import (not per-request) ────────────
# "base" is fast but the weakest model and is the most prone to inventing text
# on noisy input. "small" is noticeably more accurate; swap freely.
WHISPER_MODEL = "small"

# Whisper has no built-in "is this silence?" check, so we enforce one below.
SILENCE_RMS = 0.0015

print(f"Loading Whisper (speech-to-text) for voice endpoint [{WHISPER_MODEL}]...")
_model = whisper.load_model(WHISPER_MODEL)
print("Whisper ready.")


def transcribe_audio(audio_path: str) -> str:
    """
    Convert an audio file (.wav) to text using Whisper.

    Handles:
    - int16 → float32 conversion
    - stereo → mono
    - resampling to 16 kHz (Whisper requirement)
    - rejecting near-silent audio (Whisper hallucinates on silence)

    Returns the transcribed text, or empty string on failure.
    """
    try:
        audio, sr = sf.read(audio_path)

        # Convert to float32 in [-1, 1]
        if audio.dtype != np.float32:
            if audio.dtype == np.int16:
                audio = audio.astype(np.float32) / 32768.0
            else:
                audio = audio.astype(np.float32)

        # Stereo → mono
        if audio.ndim > 1:
            audio = audio.mean(axis=1)

        # Resample to 16 kHz if needed
        if sr != 16000:
            duration = len(audio) / sr
            target_len = int(duration * 16000)
            audio = np.interp(
                np.linspace(0, len(audio), target_len, endpoint=False),
                np.arange(len(audio)),
                audio,
            ).astype(np.float32)

        # ── Silence guard ──────────────────────────────────────────────
        # Without this, Whisper fabricates text for near-empty input
        # (e.g. "1.5% 2.5% 2.5% ...") and the user sees meaningless numbers.
        rms = float(np.sqrt(np.mean(np.square(audio)))) if len(audio) else 0.0
        if rms < SILENCE_RMS:
            print(f"[Whisper] Rejected silent audio (rms={rms:.6f}).")
            return ""

        result = _model.transcribe(
            audio,
            fp16=False,
            language="en",
            task="transcribe",
            temperature=0.0,              # greedy = far less hallucination
            no_speech_threshold=0.6,      # trust Whisper's own VAD
            condition_on_previous_text=False,  # stops runaway repetition loops
            initial_prompt=(
                "A university student is talking about their feelings, stress, "
                "sleep and exams."
            ),
        )

        text = result.get("text", "").strip()

        # Second guard: Whisper sometimes returns bracketed noise like
        # "[BLANK_AUDIO]" or stray numbers on very poor audio.
        if not text or text.startswith("[") or text.replace("%", "").replace(".", "").strip().isdigit():
            print(f"[Whisper] Discarded non-speech output: {text[:60]!r}")
            return ""

        return text

    except Exception as e:
        print(f"[Whisper] Transcription error: {e}")
        return ""