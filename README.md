# Local Music Player (MP3/WAV/FLAC + LRC)

A lightweight browser-based music player for local files.

## Features

- Plays local `.mp3`, `.wav`, and `.flac` files.
- Loads synced `.lrc` lyrics and highlights lines during playback.
- Simple library, next/previous track controls, seek bar, and volume control.

## Usage

1. Serve this folder with any static web server, for example:

   ```bash
   python3 -m http.server 8000
   ```

2. Open `http://localhost:8000` in your browser.
3. Click **Choose files** and select your audio files plus matching `.lrc` files.
4. For lyric matching, keep the same base filename:
   - `MySong.mp3`
   - `MySong.lrc`

## LRC format notes

- Timestamp format supported: `[mm:ss]` and `[mm:ss.xxx]`.
- Multiple timestamps on one line are supported.
