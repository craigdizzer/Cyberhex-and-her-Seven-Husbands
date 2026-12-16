# Full-cast audio: where we are (2026-12-16)

Goal: full-cast ElevenLabs audio for the dev "Listen" player (`dev/listen.js`, "Full cast" voice option).

Done
- 23 voices designed, picked by Massa and saved in ElevenLabs (Creator plan). IDs are in `dev/audio/voices.json`.
- Speaker-tagged scripts: `dev/audio/script-<id>.json` (drafts, specials, book11, book12).
- Generator: `tools/audio/make_audio.py <id> [--dry-run] [--scenes 0-2]`. Needs `ELEVENLABS_API_KEY` and ffmpeg. Caches lines in `tools/audio/cache` (gitignored). Writes `dev/audio/<id>/s<N>.mp3` + `index.json`.
- Test page: `dev/book11.html` (copy of published Book 11; remove after the test, per the remove-on-publish rule).

Next
1. Massa creates a NEW ElevenLabs key (the old one was pasted in chat and must be deleted), adds it as environment variable `ELEVENLABS_API_KEY` for the Claude Code environment, and allows `api.elevenlabs.io` plus the audio host domain (`elevenlabsusercontent.com`) under Settings > Capabilities. Start a fresh session.
2. Verify: `npx -y @elevenlabs/cli@latest onboard check --env-path .env` (never print the key or .env).
3. `python3 tools/audio/make_audio.py book11 --dry-run`, then `--scenes 0-2` and send Massa the audio. Book 11 is about 32,400 characters (about 32k credits of 121k per month).
4. If approved, run the full book, commit `dev/audio/book11`, test `dev/book11.html` Listen.

Rules
- Google Drive is read-only. Publish to the live site only when Massa says "publish". No PRs unless asked.
- Never ask for, accept or store an API key in chat; never put it in code or the browser.
- Voices are invented from quality descriptions; never imitate real people.
- Commit trailers: Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com> and the session URL.
