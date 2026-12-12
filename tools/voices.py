# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["piper-tts==1.9.1"]
# ///
"""Rebuild the optional announcer pack with uv run --python 3.12 tools/voices.py."""

import hashlib
import subprocess
import tempfile
import wave
from pathlib import Path

from piper_tts import PiperVoice, SynthesisConfig

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".artifacts" / "speech"
BASE = "https://huggingface.co/rhasspy/piper-voices/resolve"
REV = "5e5cbfd83ff2692b1220d72e3effc4a4a62c6dd7"
MODEL = "en_US-ljspeech-medium.onnx"
CHECKSUMS = {
    MODEL: "6f52a751e2349abe7a76735eb09dc1875298c77ea2342ffd2fef79ff81b87f22",
    MODEL + ".json": "141d612cc0a95ed7efc1ca936b845c2364967f2e9217c5dbfcf69fc4d6c65860",
}

# Event, line and pace. Short calls leave room for the next sound effect.
CALLS = [
    ("start", "Ride the wave!", 0.92),
    ("turbo", "Turbo!", 1.00),
    ("flip", "Nice flip!", 0.93),
    ("over", "Wipeout!", 1.08),
    ("best", "New record!", 0.98),
    ("ouch", "Ouch!", 0.96),
    ("again", "Let's go!", 0.93),
    ("cool", "Awesome!", 1.00),
    ("crest", "Big air!", 0.98),
    ("clean", "Smooth landing!", 0.92),
]


def prepare_model():
    CACHE.mkdir(parents=True, exist_ok=True)
    for name, expected in CHECKSUMS.items():
        path = CACHE / name
        if not path.exists():
            url = f"{BASE}/{REV}/en/en_US/ljspeech/medium/{name}"
            with tempfile.TemporaryDirectory(dir=CACHE) as tmp:
                download = Path(tmp) / name
                subprocess.run(
                    ["curl", "-fsSL", "--connect-timeout", "10", "--max-time", "180",
                     url, "-o", download], check=True
                )
                download.replace(path)
        with path.open("rb") as src:
            if hashlib.file_digest(src, "sha256").hexdigest() != expected:
                raise ValueError(f"Unexpected checksum for {path}. Remove it and retry.")


def main():
    prepare_model()
    voice = PiperVoice.load(CACHE / MODEL)
    effects = (
        "silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.015,"
        "areverse,silenceremove=start_periods=1:start_threshold=-52dB:start_silence=0.065,"
        "areverse,highpass=f=110,asetrate=23814,aresample=24000,"
        "acompressor=threshold=0.15:ratio=3:attack=4:release=55:makeup=1.45,"
        "aecho=0.84:0.91:56|110:0.18|0.08,alimiter=limit=0.90:level=false"
    )
    with tempfile.TemporaryDirectory() as tmp:
        for key, line, pace in CALLS:
            wav = Path(tmp) / (key + ".wav")
            config = SynthesisConfig(length_scale=pace, noise_scale=0.42, noise_w_scale=0.4)
            with wave.open(str(wav), "wb") as stream:
                voice.synthesize_wav(line, stream, syn_config=config)
            subprocess.run(
                ["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-af", effects,
                 "-map_metadata", "-1", "-c:a", "libmp3lame", "-b:a", "96k",
                 Path(tmp) / (key + ".mp3")], check=True
            )
        out = ROOT / "audio"
        out.mkdir(exist_ok=True)
        for key, _, _ in CALLS:
            name = key + ".mp3"
            (out / name).write_bytes((Path(tmp) / name).read_bytes())


if __name__ == "__main__":
    main()
