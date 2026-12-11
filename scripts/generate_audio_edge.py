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

import edge_tts

# Keep in step with VOICE in scripts/lib.mjs (it is part of every clip's file name)
VOICE = "ar-EG-SalmaNeural"
OUT = "public/audio"

jobs = {}
for path in sorted(glob.glob("public/content/stories/*.json")):
    with open(path, encoding="utf-8") as f:
        story = json.load(f)
    for s in story["sentences"]:
        jobs[s["audio"]] = s["audioText"]
        for w in s["words"]:
            jobs[w["audio"]] = w["clean"]

todo = [(p, t) for p, t in jobs.items() if not os.path.exists(f"{OUT}/{p}")]
print(f"{len(jobs)} clips needed, {len(todo)} missing")
os.makedirs(f"{OUT}/s", exist_ok=True)
os.makedirs(f"{OUT}/w", exist_ok=True)

failed = []
done = 0


async def make(path, text, sem):
    global done
    out = f"{OUT}/{path}"
    tmp = out + ".part"
    async with sem:
        for attempt in range(5):
            try:
                await edge_tts.Communicate(text, VOICE).save(tmp)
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
    await asyncio.gather(*(make(p, t, sem) for p, t in todo))


asyncio.run(main())
print(f"Generated {done} clips")
if failed:
    print(f"{len(failed)} clips failed (they'll be retried on the next run):")
    for p, t, e in failed[:10]:
        print(f"  {p} ({t}): {e}")
    if done == 0:
        sys.exit(1)
