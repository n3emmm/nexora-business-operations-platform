# Portfolio recordings

Both MP4s are distributed as separate assets alongside the source archive. Verify them against SHA256SUMS.txt. For local playback checks, copy them into the extracted portfolio directory before running validate-media.mjs. Do not commit them. The films were captured on the original 2.20.0 engine with synthetic records. A fresh capture on the updated engine can differ in its editor layout, dates and run identifiers.

|Film|Length|Video|
|---|---|---|
|`trailer.mp4`|54 seconds|H.264 High, 1600 × 900, 24 fps, 1,296 frames|
|`walkthrough.mp4`|4 minutes 45 seconds|H.264 High, 1600 × 900, 24 fps, 6,840 frames|

English captions are burned in. The films are silent and contain no licensed music. The app and n8n scenes use Chrome screencast frames from Playwright-driven interactions in an isolated Compose project. The edit resamples time for readability, uses subtle digital pushes, and adds custom title cards and transitions. Elapsed film time is not a latency benchmark. No synthetic UI screens are substituted.

The first sync ran on a separate fresh ledger. The temporary HTTP faults are intentionally controlled. The n8n graphs, dashboard, attempt logs, follow-up drafts, incident recovery, reports and local analyst were recorded after authentication. Neither login nor editor credentials are part of the capture. The correlation UUIDs in the operation views are public record identifiers, not authentication material. Synthetic contact fields use example.invalid. No live Gemini video claim is made.

### Reproduction in a new extracted copy

Use Windows Chrome, Node 24.24.0 and the cached n8n image. Follow TEST_REPORT.md for the Playwright installation. The FFmpeg package is a private local muxing tool, excluded from the release. Use an approved installed FFmpeg via the FFMPEG environment variable, or install the same pinned binary with permission. Only use that older binary with these locally generated inputs.

```powershell
npm.cmd install --prefix .runtime-qa/media --ignore-scripts --no-fund --no-audit --save-exact @ffmpeg-installer/win32-x64@4.1.0
$env:NX_STAGE='./.runtime-film'
$env:NX_PORT='14338'
$env:NX_EDITOR='15709'
$env:COMPOSE_PROJECT_NAME='nexora11film'
node setup.mjs --film
docker compose up -d --no-build --pull never --wait --wait-timeout 720
node capture.mjs
node render.mjs trailer walkthrough
node validate-media.mjs
docker compose stop
```

Use a new isolated Docker environment if these project volumes already exist. Never overwrite someone else's project or remove a volume. capture.mjs checks for an empty supplier set before its first import and skips previously completed scenes. It writes frame metadata under .runtime-film/shots. Do not run two recordings simultaneously. Existing MP4s are replaced by the render command. timeline.mjs documents the timing and text.

Chrome playback was tested at the beginning, after seeking into the middle and through the ending. FFmpeg decoded each full file with error-on-failure. Visual sampling was performed with contact sheets and individual frames. Raw frames and test credentials remain outside the distribution.
