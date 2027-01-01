# Distributed components

PointSave bundles the following unmodified upstream runtime files locally. Their own licenses apply. See the licenses directory and the source and build links below.

- [yt-dlp 2026.12.12](https://github.com/yt-dlp/yt-dlp/tree/2026.12.12), Python wheel renamed yt-dlp.zip. Unlicense and included notices.
- [Pyodide 314.0.8](https://github.com/pyodide/pyodide/tree/314.0.8), MPL 2.0. Includes [CPython](https://github.com/python/cpython/tree/3.14), Python Software Foundation License. Runtime distribution from [npm](https://www.npmjs.com/package/pyodide/v/314.0.8).
- [@ffmpeg/core 0.12.10](https://www.npmjs.com/package/@ffmpeg/core/v/0.12.10), single-thread FFmpeg WebAssembly build. GPL 2.0 or later. [Build scripts, dependencies and corresponding source references](https://github.com/ffmpegwasm/ffmpeg.wasm/tree/main), [FFmpeg source](https://github.com/FFmpeg/FFmpeg). This build is used unmodified in a dedicated worker via the FFmpeg command interface.

The package lock pins npm artifacts and integrity hashes. See build.py for the wheel checksum and file list. No runtime code downloads are required.
