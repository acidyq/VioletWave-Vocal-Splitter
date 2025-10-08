# VioletWave Vocal Splitter

Professional AI-powered vocal separation application with no artificial length caps. The stack pairs a React/Vite front-end with a TypeScript Express API that now calls Demucs and FFmpeg directly from Node.js—no Docker wrapper or auxiliary Python glue required. Everything ships in dark mode, tuned for large screens and pointer input.

## Highlights
- Drag‑and‑drop ingest with 16&nbsp;MB chunked uploads so multi‑hour WAV/FLAC files stream without exhausting RAM.
- Queue-aware job orchestration with Demucs v4 separation, FLAC/WAV/MP3 export options, and optional silence trimming via FFmpeg.
- Desktop‑only interface featuring live status, progress feedback, inline previews, and privacy modal.
- Files land in ephemeral temp directories and are auto-purged once jobs finish (default TTL 60 minutes).
- Deploy straight on bare-metal Node.js (Deploymint Mini compatible) with no container prerequisite.

## Repository Layout
```
client/        → Vite + React + Tailwind desktop UI
server/        → TypeScript Express API with chunked uploads, job orchestration, yt-dlp helpers
server/src/... → Pure Node implementations for Demucs + FFmpeg processing and segment rendering
var/data/      → Runtime storage for uploads, stems, manifests, and rendered segments
```

## Prerequisites
- Node.js 18+ (Node 20 recommended for native fetch & workspace npm)
- Python 3.9+ with pip
- FFmpeg (accessible on PATH)
- Demucs + PyTorch (GPU builds recommended for real-time workloads)
- Optional: GPU drivers + CUDA stack if you plan to run GPU-accelerated Demucs

You can install the Python stack manually:
```bash
python3 -m pip install --upgrade pip
python3 -m pip install "torch==2.3.1" "torchaudio==2.3.1" --extra-index-url https://download.pytorch.org/whl/cu118
python3 -m pip install demucs==4.0.1
```
For CPU-only environments drop the `--extra-index-url` flag and install the CPU variant of torch.

Verify FFmpeg is available:
```bash
ffmpeg -version
```

## Local Development
1. Install Node dependencies using npm workspaces:
   ```bash
   npm install --workspace client
   npm install --workspace server
   npm install # installs shared dev tooling like concurrently
   ```
2. In one terminal, run both front-end and API:
   ```bash
   npm run dev
   ```
   - Client dev server: `http://localhost:5173`
   - API server: `http://localhost:5050`
3. Ensure `python3`, `ffmpeg`, and the Demucs model dependencies are reachable from the API process. Override `PYTHON_BIN` or `FFMPEG_BIN` if you prefer custom binaries.
4. For production or Deploymint Mini, build once (`npm run build --workspace server`) then launch with `npm start --workspace server` on port `5050`.

### Environment Variables
| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `5050` | Express API port |
| `MAX_CONCURRENT_JOBS` | `1` | Parallel Demucs runs, increase cautiously to avoid OOM |
| `JOB_TTL_MINUTES` | `60` | How long to keep completed/failed jobs on disk |
| `PYTHON_BIN` | `python3` | Interpreter used to invoke Demucs |
| `FFMPEG_BIN` | `ffmpeg` | Override if ffmpeg is not on PATH |
| `DATA_ROOT` | `var/data` | Location for uploads, stems, and segment renders |

## Upload & Processing Limits
- Front-end chunks at 16 MB, but you can raise `UploadConfig.CHUNK_SIZE` (`client/src/utils/api.ts`).
- Default soft size guidance is 20 GB; adjust `UploadConfig.MAX_DESKTOP_SIZE_BYTES` or enforce server-side caps.
- Server writes chunks directly to disk; available storage and OS limits apply.
- The Node API transcodes Demucs output to the requested format using FFmpeg and can optionally trim silence (`trimSilence` toggle in UI).

## Node Separation Pipeline
The Express API handles the entire media workflow directly:

1. Uploaded chunks land in `var/data/jobs/<id>/chunks` and are assembled into `source.raw` when finalized.
2. Jobs are enqueued with a configurable concurrency limit and tracked via `/api/jobs/:id`.
3. Demucs runs through `python3 -m demucs` (configurable via `PYTHON_BIN`) and writes stems into `var/data/jobs/<id>/output/raw`.
4. FFmpeg (configurable via `FFMPEG_BIN`) transcodes stems to WAV, FLAC, or MP3 and applies optional silence trimming.
5. Completed assets stream via `/api/jobs/:id/download/{vocals|karaoke}` straight from disk.

Video helpers reuse the same Node process:
- `/api/video/video-info` proxies `yt-dlp` metadata for supported platforms.
- `/api/video/audio-download` renders short previews by piping `yt-dlp` output through FFmpeg.
- `/api/audio/segments` generates sample-ready loops (WAV/MP3/OGG) and exposes them from `var/data/segments/<segmentId>`.

## Extending Further
- Swap Demucs models by exposing more presets in `ProcessingOptionsPanel` and whitelisting them in the API `process` schema.
- Add 4‑stem support by extending the Node pipeline to export bass/drums/other stems and updating the UI layout.
- Integrate resumable uploads across sessions by persisting job metadata (Redis/Postgres) instead of in-memory map.
- Attach GPU resource scheduling by moving processing into a queue worker (BullMQ, Redis, or cloud task runners).

## Privacy & Cleanup
- Jobs persist under `DATA_ROOT` (`var/data` by default) and auto-purge after `JOB_TTL_MINUTES`.
- `DELETE /api/jobs/:jobId` discards results immediately; the UI calls this when the user hits “Discard job”.
- The modal copy is intentionally desktop-focused with no mobile fallback per requirement.

## Testing & Validation
- Front-end: run `npm run lint --workspace client` for TypeScript/ESLint checks.
- Back-end: `npm run build --workspace server` ensures type safety; add integration tests with a mocked Demucs binary for CI.
- Manual validation: upload a long WAV, monitor chunk progress, confirm resulting stems play inline and download with expected sizes.

Happy separating 🎧
