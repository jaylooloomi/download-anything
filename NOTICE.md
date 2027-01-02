# Distributed components

Download Anything bundles the following unmodified upstream runtime files locally. Their own licenses apply. See the licenses directory and the source and build links below.

- [yt-dlp 2026.12.12](https://github.com/yt-dlp/yt-dlp/tree/2026.12.12), Python wheel renamed yt-dlp.zip. Unlicense and included notices.
- [Mediabunny 1.66.8](https://github.com/Vanilagy/mediabunny/tree/v1.66.8), MPL 2.0. Minified browser bundle from [npm](https://www.npmjs.com/package/mediabunny/v/1.66.8), unmodified.
- [Pyodide 314.0.8](https://github.com/pyodide/pyodide/tree/314.0.8), MPL 2.0. Includes [CPython](https://github.com/python/cpython/tree/3.14), Python Software Foundation License. Runtime distribution from [npm](https://www.npmjs.com/package/pyodide/v/314.0.8).
- [Noto Serif TC](https://fonts.google.com/noto/specimen/Noto+Serif+TC), SIL Open Font License 1.1. Subset for the headings of the website in docs, license in docs/site/OFL.txt. Not part of the extension.
- Demo pictures in `tools/demo/photos` and the batch download video in `docs/demo`: stills of public NASA videos, used as examples. NASA does not endorse Download Anything. Not part of the extension.

The package lock pins npm artifacts and integrity hashes. See tools/build.py for the wheel checksum and file list. No runtime code downloads are required.
