# Development Log – VioletWave Vocal Remover

## 2025-10-07 17:20 EDT
- Rebuilt the server workspace as a pure Node.js/TypeScript service: Express API now manages job lifecycle, Demucs execution, FFmpeg transcoding, yt-dlp lookups, and segment rendering without any Docker dependency. Source lives under `server/src`, builds to CommonJS modules in `server/dist`.
- Added durable filesystem-backed storage rooted at `server/var/data/` for uploads, stem outputs, and rendered segments. Implemented periodic cleanup and optional TTLs via `JOB_TTL_MINUTES` / `JOB_TTL_FAILED_SECONDS`.
- Confirmed host prerequisites: `python3` with Torch/Torchaudio 2.3.1, Demucs CLI availability, and FFmpeg at `/opt/homebrew/bin/ffmpeg`. These paths are exported through runtime env vars (`PYTHON_BIN`, `FFMPEG_BIN`).
- Updated helper automation (`kill_start.sh`) to restart the API with `npm start --workspace server`, including dependency install and environment exports compatible with Deploymint Mini.
- Adjusted TypeScript compiler target/module and package metadata so the compiled backend runs under Node 24 (CommonJS output, `"type": "commonjs"`).
- Launched the API (`npm start --workspace server`) on `http://127.0.0.1:5050` and the Vite client (`npm run dev --workspace client -- --host 0.0.0.0`) on `http://localhost:5174`. Logs live in `/tmp/violetwave-server.log` and `/tmp/violetwave-client.log`.
- Exercised an end-to-end flow by uploading a generated 2 s sine wave: job `gsDFN4TI5OCZ` finalized, processed through Demucs, and produced `vocals.mp3` / `karaoke.mp3` assets in `server/var/data/jobs/<id>/output`, confirming the Node pipeline.

