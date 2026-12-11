# Masry Reader

A web app for reading and listening to short stories and explainers in Egyptian Arabic, with tap-a-word meanings, English and transliteration you can show or hide, and audio from Microsoft's Egyptian Arabic voice. It installs on a phone from the browser ("Add to Home Screen") and works offline.

## How it fits together

- `content/stories/*.json`: the hand-written stories (one file each). Each sentence is an English translation plus a list of words: `[arabic, franco, learner transliteration, english gloss]`. Full sentences and their transliterations are assembled from the words.
- `scripts/build-content.mjs`: checks the stories and writes what the app loads into `public/content/`.
- `scripts/generate_audio_edge.py`: creates any missing sentence and word clips in `public/audio/` with the Egyptian Arabic voice `ar-EG-SalmaNeural`, via [edge-tts](https://github.com/rany2/edge-tts) (no account needed; unofficial, so it could stop working). Clips are named after their text, so an edited sentence gets fresh audio automatically.
- `scripts/generate-audio.mjs`: the same using the official Azure Speech API. The workflow uses it instead whenever the Azure secrets below are set.
- `.github/workflows/deploy.yml`: on every push to `main`, generates missing audio, commits it, builds the app and publishes it to GitHub Pages.

## Running it locally

```
npm install
npm run dev
```

Without Azure keys the app falls back to the phone or computer's built-in Arabic voice.

## Optional: official Azure voice

Add these repository secrets to switch audio generation to the official Azure API (same voice):

- `AZURE_SPEECH_KEY`: key from an Azure Speech resource (free F0 tier is enough)
- `AZURE_SPEECH_REGION`: that resource's region, e.g. `uksouth`
