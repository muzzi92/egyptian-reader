"""Create any missing sentence clips with Gemini text-to-speech, in a Cairo Egyptian accent.

Needs GEMINI_API_KEY. Run `npm run content` first. The free tier has a daily cap, so
when Gemini says the quota is used up this stops quietly; the rest are made on a
later run, and the app plays the Microsoft voice for those sentences meanwhile.
Keep MODEL / VOICE / PROMPT in step with GEMINI_TAG in scripts/lib.mjs.
"""
import base64
import glob
import json
import os
import subprocess
import time
import urllib.error
import urllib.request

KEY = os.environ.get("GEMINI_API_KEY")
MODEL = "gemini-2.5-flash-preview-tts"
VOICE = "Orus"
# Gemini reads any long instruction aloud, so keep to its short "Say …: text" style
PROMPT = "Say in a casual Cairo Egyptian Arabic accent: "
OUT = "public/audio"
API = "https://generativelanguage.googleapis.com/v1beta"
BUDGET_SECONDS = 15 * 60


class QuotaUsedUp(Exception):
    pass


def synth(text):
    body = {
        "contents": [{"parts": [{"text": PROMPT + text}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"languageCode": "ar-EG", "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICE}}},
        },
    }
    req = urllib.request.Request(
        f"{API}/models/{MODEL}:generateContent",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "x-goog-api-key": KEY},
    )
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                res = json.load(r)
            return base64.b64decode(res["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:500]
            if e.code == 429 and ("per day" in msg.lower() or "PerDay" in msg):
                raise QuotaUsedUp(msg)
            if e.code in (429, 500, 503) and attempt < 3:
                time.sleep(20 * (attempt + 1))
                continue
            raise RuntimeError(f"HTTP {e.code}: {msg}")
        except (KeyError, IndexError):
            if attempt < 3:
                time.sleep(5)
                continue
            raise RuntimeError("no audio in Gemini's reply")


def to_mp3(pcm, path):
    raw = path + ".pcm"
    with open(raw, "wb") as f:
        f.write(pcm)
    try:
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", raw, "-b:a", "64k", path], check=True)
    finally:
        os.remove(raw)


def main():
    if not KEY:
        print("GEMINI_API_KEY not set: skipping Gemini sentences (the Microsoft voice is used instead).")
        return
    jobs = {}
    for path in sorted(glob.glob("public/content/stories/*.json")):
        with open(path, encoding="utf-8") as f:
            for s in json.load(f)["sentences"]:
                jobs[s["audio"]] = s["geminiText"]
    todo = [(p, t) for p, t in jobs.items() if not os.path.exists(f"{OUT}/{p}")]
    print(f"{len(jobs)} Gemini sentence clips needed, {len(todo)} missing")
    os.makedirs(f"{OUT}/s", exist_ok=True)
    start, done, failed = time.monotonic(), 0, 0
    for path, text in todo:
        if time.monotonic() - start > BUDGET_SECONDS:
            print("Out of time for this run; the rest will be made next time.")
            break
        try:
            to_mp3(synth(text), f"{OUT}/{path}")
            done += 1
        except QuotaUsedUp:
            print("Gemini's free daily quota is used up; the rest will be made on a later run.")
            break
        except Exception as e:
            failed += 1
            print(f"  failed {path}: {str(e)[:200]}")
        time.sleep(7)  # stay under the free tier's per-minute limit
    print(f"Generated {done} Gemini clips, {failed} failed, {len(todo) - done - failed} left for later")


main()
