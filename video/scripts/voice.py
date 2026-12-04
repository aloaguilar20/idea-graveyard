"""Generate the narration clips with Gemini TTS (Google AI Studio).

  python3 video/scripts/voice.py hook    # one beat
  python3 video/scripts/voice.py all     # every beat

Reads the voice-over from video/src/script.ts (the same text as the captions),
writes video/public/voice/<beat>.mp3 and video/src/voice.json (length and spans of speech) and prints each clip's length.
Needs GEMINI_API_KEY in .env (gitignored) and ffmpeg.
"""
import base64
import json
import os
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
MODEL = "gemini-3.8-flash-tts"
VOICE = "en-us-elio"   # "Elio" in AI Studio
# Gemini 3.8 TTS reads `text` verbatim; delivery goes in speech_metadata.style
# (https://aistudio.google.com/docs/speech-generation).
STYLE = os.environ.get("VOICE_STYLE", "energetic, confident, brisk pace, like a startup demo")


def key() -> str:
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    for line in (ROOT / ".env").read_text().splitlines():
        if line.startswith("GEMINI_API_KEY="):
            return line.split("=", 1)[1].strip().strip('"')
    sys.exit("GEMINI_API_KEY not found in .env")


def scenes() -> dict:
    """Beat id -> voice-over, read from video/src/script.ts through tsx (same text as the captions)."""
    out = subprocess.run(
        [str(ROOT / "node_modules/.bin/tsx"), "-e",
         "import { BEATS } from './src/script.ts'; console.log(JSON.stringify(BEATS.map((b) => [b.id, b.vo])))"],
        cwd=ROOT / "video", capture_output=True, text=True, check=True).stdout
    return dict(json.loads(out))


def speak(text: str, out: Path) -> float:
    body = {
        "model": MODEL,
        "input": [{"type": "user_input", "content": [{
            "type": "text", "text": text,
            "annotations": [{"type": "speech_metadata", "style": STYLE}]}]}],
        "response_format": {"type": "audio"},
        "generation_config": {"speech_config": [{"voice": VOICE}]},
    }
    req = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": key()})
    with urllib.request.urlopen(req, timeout=300) as r:
        data = json.load(r)
    audio = next(c for st in data["steps"] for c in st.get("content", []) if c.get("type") == "audio")
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "-", "-b:a", "128k", str(out)],
                   input=base64.b64decode(audio["data"]), check=True)
    probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(out)],
                           capture_output=True, text=True, check=True)
    return float(probe.stdout)


def pauses(out: Path) -> list:
    """Short pauses (0.12 s or more), mostly at commas: where clauses begin."""
    log = subprocess.run(["ffmpeg", "-i", str(out), "-af", "silencedetect=noise=-38dB:d=0.12", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    ends = [float(m.group(1)) for m in re.finditer(r"silence_end: ([0-9.]+)", log)]
    return [round(t, 2) for t in ends]


def speech(out: Path, dur: float) -> list:
    """Spans where the voice speaks (between pauses of 0.25 s or more),
    so the captions follow the real audio."""
    log = subprocess.run(["ffmpeg", "-i", str(out), "-af", "silencedetect=noise=-35dB:d=0.25", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    marks = [(m.group(1), float(m.group(2))) for m in re.finditer(r"silence_(start|end): ([0-9.]+)", log)]
    spans, cur = [], 0.0
    for kind, t in marks:
        if kind == "start":
            if t - cur > 0.05:
                spans.append([round(cur, 2), round(t, 2)])
        else:
            cur = t
    if dur - cur > 0.05 and (not marks or marks[-1][0] == "end"):
        spans.append([round(cur, 2), round(dur, 2)])
    return spans


def main():
    want = sys.argv[1:] or ["hook"]
    sc = scenes()
    ids = list(sc) if want == ["all"] else want
    timing_file = ROOT / "video/src/voice.json"
    timing = json.loads(timing_file.read_text()) if timing_file.exists() else {}
    for i in ids:
        out = ROOT / "video/public/voice" / f"{i}.mp3"
        secs = speak(sc[i], out)
        timing[i] = {"seconds": round(secs, 2), "speech": speech(out, secs), "resumes": pauses(out)}
        timing_file.write_text(json.dumps(timing, indent=1) + "\n")
        words = len(sc[i].split())
        print(f"{i}: {secs:.1f} s, {words} words, {words / secs * 60:.0f} wpm")


if __name__ == "__main__":
    main()
