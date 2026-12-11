"""Listening test: Gemini text-to-speech in Egyptian Arabic, next to the current voice.

Reads content/gemini-test.json, writes MP3s plus public/audio-test/gemini.html and
gemini-log.txt (which records which model worked and any errors, e.g. free-tier limits).
"""
import base64
import html
import json
import os
import subprocess
import time
import urllib.error
import urllib.request

KEY = os.environ.get("GEMINI_API_KEY")
OUT = "public/audio-test"
API = "https://generativelanguage.googleapis.com/v1beta"
log = []


def say(msg):
    print(msg, flush=True)
    log.append(msg)
    os.makedirs(OUT, exist_ok=True)
    with open(f"{OUT}/gemini-log.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(log))


def call(url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, headers={"Content-Type": "application/json", "x-goog-api-key": KEY})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.load(r)


# Gemini reads any long instruction aloud, so keep to its short "Say …: text" style
PROMPT = "Say in a casual Cairo Egyptian Arabic accent: "

VARIANTS = [
    ("G1", "Gemini, normal spelling, male voice", "ar", "Orus"),
    ("G2", "Gemini, pronunciation spelling, male voice", "phonetic", "Orus"),
    ("G3", "Gemini, normal spelling, female voice", "ar", "Kore"),
]


def synth(model, text, voice):
    body = {
        "contents": [{"parts": [{"text": PROMPT + text}]}],
        "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"languageCode": "ar-EG", "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}},
    }
    for attempt in range(4):
        try:
            res = call(f"{API}/models/{model}:generateContent", body)
            part = res["candidates"][0]["content"]["parts"][0]["inlineData"]
            return base64.b64decode(part["data"]), part.get("mimeType", "")
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:400]
            if e.code in (429, 500, 503) and attempt < 3:
                say(f"  {model} HTTP {e.code}, retrying: {msg[:160]}")
                time.sleep(20 * (attempt + 1))
                continue
            raise RuntimeError(f"HTTP {e.code}: {msg}")


def to_mp3(pcm, path):
    raw = path + ".pcm"
    with open(raw, "wb") as f:
        f.write(pcm)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "s16le", "-ar", "24000", "-ac", "1", "-i", raw, "-b:a", "64k", path], check=True)
    os.remove(raw)


def main():
    if not KEY:
        say("GEMINI_API_KEY not set")
        return
    items = json.load(open("content/gemini-test.json", encoding="utf-8"))
    os.makedirs(OUT, exist_ok=True)
    try:
        models = [m["name"].split("/")[-1] for m in call(f"{API}/models?pageSize=200")["models"] if "tts" in m["name"].lower()]
    except Exception as e:
        say(f"Could not list models: {e}")
        models = []
    say(f"TTS models on this key: {models}")
    order = sorted(models, key=lambda m: ("pro" in m, "lite" in m, m), reverse=False)
    if not order:
        order = ["gemini-2.5-flash-preview-tts"]

    model = None
    rows = []
    for it in items:
        for key, label, field, voice in VARIANTS:
            path = f"{OUT}/{it['n']}{key}.mp3"
            if os.path.exists(path):
                rows.append((it, key, label, None))
                continue
            candidates = [model] if model else order
            err = None
            for m in candidates:
                try:
                    pcm, mime = synth(m, it[field], voice)
                except Exception as e:
                    err = f"{m}: {e}"
                    say(f"  failed {it['n']}{key} with {err[:300]}")
                    continue
                try:
                    to_mp3(pcm, path)
                    if model != m:
                        say(f"Using model {m} ({mime})")
                    model = m
                    err = None
                    break
                except Exception as e:
                    err = f"converting audio failed: {e}"
                    say(err)
                    break
            rows.append((it, key, label, err))
            time.sleep(8)  # stay under free-tier per-minute limits

    page = ['<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gemini voice test</title>',
            '<style>body{font-family:system-ui;max-width:640px;margin:24px auto;padding:0 16px}audio{width:100%}h2{font-size:17px;margin-top:28px}p{margin:4px 0}.ar{font-size:22px;direction:rtl;text-align:right}.err{color:#a33;font-size:13px}</style>',
            '<h1>Gemini vs the current voice</h1>']
    for it in items:
        page.append(f'<h2>Sentence {it["n"]}</h2><p class="ar">{html.escape(it["ar"])}</p><p><i>{html.escape(it["ln"])}</i></p><p>{html.escape(it["en"])}</p>')
        page.append(f'<p><b>C</b>: current voice (Microsoft, male, pronunciation spelling)</p><audio controls preload="none" src="{it["n"]}C.mp3"></audio>')
        for r_it, key, label, err in rows:
            if r_it is not it:
                continue
            page.append(f"<p><b>{key}</b>: {label}</p>")
            page.append(f'<p class="err">Not generated: {html.escape(err[:200])}</p>' if err else f'<audio controls preload="none" src="{it["n"]}{key}.mp3"></audio>')
    with open(f"{OUT}/gemini.html", "w", encoding="utf-8") as f:
        f.write("\n".join(page))
    with open(f"{OUT}/gemini-log.txt", "w", encoding="utf-8") as f:
        f.write("\n".join(log))


main()
