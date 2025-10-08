# Windsurf Prompt — Add “Extract Audio Segments → Game-Ready Assets” Feature

You are an expert full-stack engineer working in Windsurf. Extend the existing PasteBeam-style web app (Node.js + Express API, vanilla JS frontend) to support extracting **audio segments** from a video URL and converting them into **game-development–ready audio assets** with browser preview and download links.

## Context (from project docs)
- Server: Node.js + Express on `http://localhost:3000`
- Existing endpoints include `/api/health`, `/api/video-info` using `yt-dlp-wrap`
- Frontend: vanilla JS/HTML/CSS single-page app under `public/`
- Security: Helmet, CORS; URL validation in place
- Platforms: YouTube, TikTok, Instagram, Facebook, Vimeo, X/Twitter, etc.

## High-Level Feature
1. User pastes a video URL (existing flow).
2. App fetches audio track info for that URL.
3. User gets a **waveform with region selection** (drag start/end).
4. Click “Export Segment” → server extracts the chosen range and exports **game-ready audio**:
   - Formats: `.wav` (16-bit PCM), `.ogg` (Vorbis), `.mp3`
   - Sample rate: user-selectable **44,100 Hz** or **48,000 Hz** (default 48k)
   - Channel: Mono or Stereo (default Stereo)
   - Options: Normalize to −1.0 dBTP, optional 5 ms fade-in/out, optional **zero-crossing** alignment at segment boundaries
5. Server returns a **manifest** including file sizes, duration, preview URLs.
6. UI shows an inline **audio preview player** and **download buttons** per format.

## Tech Choices
- **yt-dlp-wrap** (already present) to resolve the best audio stream URL or to pre-download audio when needed.
- **ffmpeg-static** + **fluent-ffmpeg** for cutting/processing.
- **wavesurfer.js** (frontend) for waveform visualization and draggable region selection (no build tools; load via CDN).
- Temporary assets stored under `/tmp/exports` (auto-clean policy).
- Expose static downloads via `/exports/...`.

## Acceptance Criteria
- Paste a valid supported URL → waveform appears after analysis.
- User can drag to select any time range; UI displays start/end (mm:ss.ms) and length.
- “Export Segment” posts `{ url, startMs, endMs, sampleRate, channels, normalize, fades, zeroCross }`.
- Server returns `{ id, durationMs, files: [ { format, href, sizeBytes } ] }`.
- Clicking preview plays the rendered file. Download links work.
- Handles long videos (2h+) and short clips (< 1s, gracefully reject < 100 ms).
- Errors are surfaced with actionable messages (unsupported URL, invalid range, processing failed).
- Security: Only temporary assets accessible; no arbitrary file reads.
- Unit test for parameter validation; smoke test for ffmpeg invocation construction.

## Tasks

### 1) Install deps
Run:
```
npm i ffmpeg-static fluent-ffmpeg wavesurfer.js
```

### 2) Create server utilities and routes

Create these files (each line is a full path from repo root):

```
server/audio/ffmpegClient.js  
server/audio/segmentService.js  
server/routes/audioRoutes.js  
```

**`server/audio/ffmpegClient.js`**
- Export a function that returns a configured `fluent-ffmpeg` instance wired to `ffmpeg-static`.
- Helpers:
  - `probe(urlOrPath)`: returns duration, streams, sample rate, channels.
  - `extractSegment({ input, startMs, endMs, sampleRate, channels, normalize, fades, zeroCross, format, outPath })`
    - Use `-ss` and `-to` for precise segmenting.
    - Re-encode to target format (WAV, OGG, MP3).
    - Normalization: `loudnorm` filter.
    - Fades: 5 ms in/out.
    - Zero-cross alignment: approximate by padding and checking silence boundaries.
    - Ensure temp folder exists.

**`server/audio/segmentService.js`**
- `resolveAudioInput(url)`: pick best audio stream via yt-dlp-wrap.
- `createExportId()`: unique id.
- `exportSegment(params)`: orchestrates validation, ffmpeg calls, manifest.
- `cleanupOldExports(maxAgeMinutes = 120)`: delete stale files.

**`server/routes/audioRoutes.js`**
- `POST /api/audio/segments`
- `GET /api/audio/manifest/:id`
- Mount static `/exports`.
- Integrate cleanup interval.

**Integrate route**
- Add to `server.js`: `app.use('/api/audio', audioRoutes)`.

### 3) Frontend UI

Create/update files:
```
public/components/waveform.js  
public/components/segmentControls.js  
public/styles/audio.css  
```

**Changes to `public/index.html`**
- Add waveform + controls + results containers.
- Load wavesurfer.js via CDN.

**`public/components/waveform.js`**
- Initialize WaveSurfer with regions plugin.
- Region selection triggers callbacks.
- Overlay with start/end/length.

**`public/components/segmentControls.js`**
- Controls for sample rate, channels, normalize, fades, zero-cross.
- “Export Segment” → POST request.
- Render previews with `<audio>` + download links.

**`public/styles/audio.css`**
- Layout styles for waveform, controls, results.

### 4) Validation & Errors
- URL validation.
- Reject segments < 100 ms.
- Helpful error messages.
- Path traversal prevention.

### 5) Tests
```
tests/server/segmentService.spec.js  
tests/server/audioRoutes.spec.js  
```

- Mock ffmpeg.
- Validate param checks.
- Happy path returns manifest.

## Example API Shapes

**POST** `/api/audio/segments`
```json
{
  "url": "https://www.youtube.com/watch?v=XXXX",
  "startMs": 15000,
  "endMs": 27000,
  "sampleRate": 48000,
  "channels": 2,
  "normalize": true,
  "fades": true,
  "zeroCross": true
}
```

**Response**
```json
{
  "id": "seg_9f2a1c",
  "durationMs": 12000,
  "files": [
    {"format":"wav","href":"/exports/seg_9f2a1c.wav","sizeBytes": 524288},
    {"format":"ogg","href":"/exports/seg_9f2a1c.ogg","sizeBytes": 131072},
    {"format":"mp3","href":"/exports/seg_9f2a1c.mp3","sizeBytes": 196608}
  ]
}
```

## Files to Create/Update
```
server/audio/ffmpegClient.js  
server/audio/segmentService.js  
server/routes/audioRoutes.js  
public/components/waveform.js  
public/components/segmentControls.js  
public/styles/audio.css  
tests/server/segmentService.spec.js  
tests/server/audioRoutes.spec.js  
```

## Stretch Goals
- BPM & key detection.
- Loop-ready export mode.
- Batch regions → ZIP export.

**Deliver the full implementation, update `server.js`, mount `/exports`, and wire UI in `index.html`.**