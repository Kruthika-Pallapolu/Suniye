import asyncio
import io
import os
import wave

import numpy as np
from fastapi import FastAPI, HTTPException, Request
from faster_whisper import WhisperModel

MODEL_NAME = os.getenv("LOCAL_WHISPER_MODEL", "small")
MODEL_CACHE = os.getenv("HF_HOME", "/models/huggingface")
MODEL = None
MODEL_STATE = "loading"
MODEL_ERROR = None
INFERENCE_LOCK = asyncio.Lock()
app = FastAPI(title="Suniye local speech engine")

LANGUAGE_CODES = {
    "en": "en-IN", "te": "te-IN", "hi": "hi-IN", "ta": "ta-IN",
    "kn": "kn-IN", "ml": "ml-IN", "mr": "mr-IN",
}


def load_model():
    global MODEL, MODEL_STATE, MODEL_ERROR
    try:
        os.makedirs(MODEL_CACHE, exist_ok=True)
        MODEL = WhisperModel(MODEL_NAME, device="cpu", compute_type="int8", download_root=MODEL_CACHE)
        MODEL_STATE = "ready"
        print(f"[local-asr] model ready name={MODEL_NAME} device=cpu compute=int8", flush=True)
    except Exception as error:
        MODEL_ERROR = type(error).__name__
        MODEL_STATE = "error"
        print(f"[local-asr] model initialization failed type={MODEL_ERROR}", flush=True)


@app.on_event("startup")
async def start_model_load():
    asyncio.create_task(asyncio.to_thread(load_model))


@app.get("/health")
async def health():
    return {"ready": MODEL is not None, "state": MODEL_STATE, "model": MODEL_NAME if MODEL else None}


def read_pcm_wav(body: bytes):
    try:
        with wave.open(io.BytesIO(body), "rb") as source:
            channels = source.getnchannels()
            sample_rate = source.getframerate()
            sample_width = source.getsampwidth()
            frames = source.getnframes()
            if sample_width != 2 or channels not in (1, 2) or frames <= 0:
                raise ValueError("Audio must be non-empty 16-bit mono or stereo PCM WAV.")
            samples = np.frombuffer(source.readframes(frames), dtype="<i2").astype(np.float32) / 32768.0
    except (wave.Error, EOFError) as error:
        raise ValueError("Local Whisper accepts a valid PCM WAV recording.") from error
    if channels == 2:
        samples = samples.reshape(-1, 2).mean(axis=1)
    if sample_rate != 16000:
        target_count = round(len(samples) * 16000 / sample_rate)
        source_positions = np.arange(len(samples), dtype=np.float64)
        target_positions = np.arange(target_count, dtype=np.float64) * sample_rate / 16000
        samples = np.interp(target_positions, source_positions, samples).astype(np.float32)
    return samples


def infer(samples):
    if MODEL is None:
        raise RuntimeError("Local Whisper model is not ready.")
    segments, info = MODEL.transcribe(
        samples, task="transcribe", beam_size=3, vad_filter=True,
        condition_on_previous_text=False,
    )
    transcript = " ".join(segment.text.strip() for segment in segments).strip()
    english_translation = transcript
    if transcript and info.language != "en":
        translated_segments, _ = MODEL.transcribe(
            samples, task="translate", beam_size=3, vad_filter=True,
            condition_on_previous_text=False,
        )
        english_translation = " ".join(segment.text.strip() for segment in translated_segments).strip()
    return {
        "transcript": transcript,
        "languageCode": LANGUAGE_CODES.get(info.language, info.language),
        "languageProbability": info.language_probability,
        "matchingText": english_translation,
        "translatedText": english_translation if info.language != "en" else None,
        "translationLanguageCode": "en-IN" if info.language != "en" else None,
        "engine": "local-whisper",
    }


@app.post("/transcribe")
async def transcribe(request: Request):
    if MODEL is None:
        raise HTTPException(status_code=503, detail="Local Whisper model is still loading.")
    try:
        samples = read_pcm_wav(await request.body())
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    seconds = len(samples) / 16000
    if seconds < 0.45:
        raise HTTPException(status_code=422, detail="Recording is too short to transcribe.")
    if seconds > 30:
        raise HTTPException(status_code=413, detail="Local Whisper recordings are limited to 30 seconds.")
    rms = float(np.sqrt(np.mean(samples * samples)))
    peak = float(np.max(np.abs(samples)))
    if peak < 0.0005 or rms < 0.0001:
        raise HTTPException(status_code=422, detail="Recording contains silence or near-silence.")
    async with INFERENCE_LOCK:
        result = await asyncio.to_thread(infer, samples)
    if not result["transcript"]:
        raise HTTPException(status_code=422, detail="Local Whisper did not detect speech.")
    print(f"[local-asr] inference complete seconds={seconds:.2f} samples={len(samples)} language={result['languageCode']} transcriptChars={len(result['transcript'])}", flush=True)
    return result
