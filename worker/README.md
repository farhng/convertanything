# Conversion Worker Server

A self-hosted file conversion API powered by FFmpeg, LibreOffice, and ImageMagick.

## Deploy Options

- **Railway**: `railway up` (easiest)
- **Fly.io**: `fly launch && fly deploy`
- **Render**: Connect repo, select Docker
- **Any VPS**: `docker build -t converter . && docker run -p 3000:3000 converter`

## Setup

1. Deploy this folder as a Docker container
2. Set the `WORKER_API_KEY` environment variable on the server (any random string)
3. Add the same key as a secret in Lovable Cloud called `CONVERSION_WORKER_KEY`
4. Set `CONVERSION_WORKER_URL` secret in Lovable Cloud to your deployed URL (e.g. `https://your-app.railway.app`)

## API

`POST /convert` — multipart form upload with fields:
- `file` — the input file
- `sourceFormat` — e.g. `pdf`
- `targetFormat` — e.g. `docx`

Returns the converted file as a binary download.

## Supported Conversions

| Category | Formats | Engine |
|----------|---------|--------|
| Documents | PDF↔DOCX, DOC→PDF, DOCX→TXT, TXT→PDF, ODT→DOCX, RTF→DOCX | LibreOffice |
| Images | JPG↔PNG, HEIC→JPG, WEBP→JPG/PNG, SVG→PNG, BMP→JPG, TIFF→JPG | ImageMagick |
| Video | MP4↔AVI, MKV→MP4, MOV→MP4, WEBM→MP4, MP4→GIF | FFmpeg |
| Audio | MP3↔WAV, M4A→MP3, FLAC→MP3, AAC→MP3, WAV→AAC | FFmpeg |
| Archives | RAR→ZIP, ZIP↔7Z, TAR→ZIP | p7zip |
