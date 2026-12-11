"""Create any missing audio clips with the Egyptian Arabic voice, using edge-tts.

edge-tts uses the text-to-speech service behind Microsoft Edge's Read Aloud. It
needs no account or key, but it is not an official API and could stop working;
clips already made are kept in the repo either way. Run `npm run content` first.
"""
import asyncio
import glob
import json
import os
import sys
import time

import edge_tts

# Keep in step with VOICE in scripts/lib.mjs (it is part of every clip's file name)
VOICE = "ar-EG-ShakirNeural"
OUT = "public/audio"

jobs = {}
for path in sorted(glob.glob("public/content/stories/*.json")):
    with open(path, encoding="utf-8") as f:
        story = json.load(f)
    for s in story["sentences"]:
        jobs[s["audio"]] = s["audioText"]
        for w in s["words"]:
            jobs[w["audio"]] = w["spoken"]

todo = [(p, t, VOICE) for p, t in jobs.items() if not os.path.exists(f"{OUT}/{p}")]

# Optional listening test (content/audio-test.json → public/audio-test)
if os.path.exists("content/audio-test.json"):
    with open("content/audio-test.json", encoding="utf-8") as f:
        for item in json.load(f):
            if not os.path.exists(f"public/audio-test/{item['file']}"):
                todo.append(("../audio-test/" + item["file"], item["text"], item["voice"]))
print(f"{len(jobs)} clips needed, {len(todo)} missing")
os.makedirs(f"{OUT}/s", exist_ok=True)
os.makedirs(f"{OUT}/w", exist_ok=True)

failed = []
done = 0
# Stop starting new clips after 15 minutes so the ones made so far still get saved
DEADLINE = time.monotonic() + 15 * 60


async def make(path, text, voice, sem):
    global done
    out = f"{OUT}/{path}"
    tmp = out + ".part"
    async with sem:
        if time.monotonic() > DEADLINE:
            failed.append((path, text, 'out of time'))
            return
        for attempt in range(5):
            try:
                await asyncio.wait_for(edge_tts.Communicate(text, voice).save(tmp), timeout=45)
                if os.path.getsize(tmp) < 500:
                    raise RuntimeError("empty audio")
                os.replace(tmp, out)
                done += 1
                if done % 50 == 0:
                    print(f"  {done} done")
                return
            except Exception as e:  # network hiccups, throttling
                last = e
                await asyncio.sleep(2 * (attempt + 1))
        if os.path.exists(tmp):
            os.remove(tmp)
        failed.append((path, text, repr(last)))


async def main():
    sem = asyncio.Semaphore(4)
    await asyncio.gather(*(make(p, t, v, sem) for p, t, v in todo))


asyncio.run(main())
print(f"Generated {done} clips")
if failed:
    print(f"{len(failed)} clips failed (they'll be retried on the next run):")
    for p, t, e in failed[:10]:
        print(f"  {p} ({t}): {e}")
    if done == 0:
        sys.exit(1)
