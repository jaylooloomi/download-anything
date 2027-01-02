# Download Anything

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="license: MIT"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/version-2.16.0-informational" alt="version: 2.16.0"></a>
  <img src="https://img.shields.io/badge/platform-Chrome%20137%2B%20desktop-lightgrey" alt="platform: Chrome 137+ desktop">
  <img src="https://img.shields.io/badge/JavaScript-Manifest%20V3-F7DF1E" alt="JavaScript: Manifest V3">
  <a href="docs/README.zh-TW.md"><img src="https://img.shields.io/badge/lang-%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87-green" alt="lang: 繁體中文"></a>
  <a href="docs/README.ja.md"><img src="https://img.shields.io/badge/lang-%E6%97%A5%E6%9C%AC%E8%AA%9E-green" alt="lang: 日本語"></a>
  <a href="docs/README.ko.md"><img src="https://img.shields.io/badge/lang-%ED%95%9C%EA%B5%AD%EC%96%B4-green" alt="lang: 한국어"></a>
</p>

<img src="docs/images/hero.webp" width="100%" alt="A black cat watches a photo, a video and a song fly from a browser window into a folder">

## If you can see it, you can save it.

Found an image, a video or a song you want to keep? **Right-click it and choose "Download".** No hunting for links, no pasting addresses into other websites.

**[Download the ZIP](https://github.com/jaylooloomi/download-anything/archive/refs/heads/main.zip)** · [Install](#install) · [Right-click](#right-click-to-download) · [All tabs](#videos-in-all-tabs) · [YouTube](#youtube-quality) · [Download center](#download-center) · [The cat](#the-cat)

[![A black cat shows how Download Anything works: right-click, all tabs, quality and the download center](docs/demo/tour-en.gif)](docs/demo/tour-en.mp4)

Click the animation for the [46-second tour in full quality](docs/demo/tour-en.mp4).

## Highlights

- **Right-click and save.** Images, videos and music on ordinary web pages.
- **Every tab in one panel.** See what is playing where, and download one or many at once.
- **Pick your quality.** Video and audio are joined into one MP4 inside Chrome.
- **Sorted for you.** Downloads are filed under Videos, Images, Music and Other, so you never dig through one long list.
- **A wall of your files.** Switch to Files and everything you saved fills the screen as thumbnails. Spot the one you need at a glance.
- **Nothing else to install.** No helper app, no Python, no FFmpeg, no upload to a conversion site.

[![Eight images and four videos are saved in two batches, then appear together on the file wall](docs/demo/batch-en.gif)](docs/demo/batch-en.mp4)

Save every image on a page, then the videos in all your tabs, and find them together on the wall. Pictures: NASA.

Works in Chrome 137 or later on a computer. Some websites limit downloads. Save only what you have the right to keep.

## Install

1. **Download and unzip** the [ZIP file](https://github.com/jaylooloomi/download-anything/archive/refs/heads/main.zip). Move the `download-anything-main` folder somewhere it can stay.
2. **Open the extensions page.** Type `chrome://extensions/` in the address bar and press Enter.
3. **Load Download Anything.** Turn on **Developer mode** at the top right, click **Load unpacked**, and choose the folder that contains `manifest.json`.
4. **Check the card.** Download Anything appears, and its switch is on.

   ![The Chrome extensions page with Download Anything turned on](docs/images/chrome-install.png)

5. **Pin it and reload.** Click the puzzle icon in the toolbar, pin Download Anything, then reload the pages you already had open.

> **Can't find manifest.json?** Unzip the file first, then open the folder one level deeper. Keep the folder after installing, because Chrome loads Download Anything from it.

<details>
<summary>How do I update?</summary>

Copy the new files over the folder you loaded, open `chrome://extensions/`, click the round arrow on the Download Anything card, and reload your pages. If you load a new folder instead, turn the old version off first.

</details>

## Right-click to download

Right-click an image and choose **Download (.jpg)**. Videos and audio work the same way. The button shows the file type when it is known.

![Right-clicking a NASA photo shows the download button](docs/images/right-click.png)

- **No download button?** Press `Alt + Shift + S`, or click **Picker** in the panel. Point at what you want until it has a green frame, then click it.
- **Want Chrome's own menu?** Hold Shift while you right-click. Press Esc to close the Download Anything menu.

## Videos in all tabs

Click **Download Anything** in the toolbar. Find the video by its thumbnail and title, then press the button on the right. Click the thumbnail to go to its tab.

![The Download Anything panel shows a video with its controls and download button](docs/images/popup.png)

Videos of 15 seconds or less are often ads or previews, so they are folded under **Likely ads**. If a video is missing, play it for a few seconds and open the panel again. Sleeping tabs, restricted pages and some embedded players may not be listed.

### Download several at once

1. Click **Select** at the bottom right, then tick the videos or click **Select all**.
2. Set **Max quality** if there are YouTube or streaming videos, then click **Download**.
3. Keep the download center open while it works. You can retry anything that did not finish.

Each batch gets its own folder inside Downloads. If another extension controls where files go, they are saved directly in Downloads and Download Anything tells you.

### Music

Play the song, open the panel and press the button. Streamed music is saved as M4A, and MP3 files stay MP3. Encrypted or DRM-protected music is not supported.

## YouTube quality

1. Open a video or Short, then download it from the panel or by right-clicking.
2. Check the title, choose a quality, and click **Download MP4**.

   ![Choosing 1080p, with the estimated file size on the right](docs/images/b-quality.png)

3. Keep that tab open until it says the MP4 is saved. You can use other tabs meanwhile.

<details>
<summary>Limits and details</summary>

- Up to 1080p, H.264 is preferred. Higher qualities use AV1, which plays in Chrome and VLC. Nothing is re-encoded.
- Keep about twice the file size free on your disk while downloading.
- If the first lookup fails, the built-in yt-dlp tries again, which takes about 10 seconds.
- Videos that need sign-in, have an age limit, are made for kids, are live, or are encrypted may not be available.

</details>

## Download center

Open **Download center** from the panel to see progress and to pause, resume or cancel. If the connection drops and the server allows it, **Resume** continues where it stopped.

![The download center lists files with thumbnail, name, size, type and source](docs/images/center-2.9.0.png)

### Find files fast

- **Sorted by type.** The menu on the left shows All, Videos, Images, Music or Other.
- **Files view.** Click **Files** at the top right for a wall of thumbnails. Drag the slider to make them smaller and see more at once.
- **Search.** Type part of a file name at the top.

![Files view: a wall of thumbnails](docs/images/wall.png)

### File actions

Each file has buttons to open it, show it in its folder, open the page it came from, or delete it. **Deleting is permanent**: the file leaves your computer without going to the recycle bin. **Delete all** removes every file in the current filter and search.

The list covers Download Anything files among Chrome's last 200 downloads. Files you have moved or deleted are left out.

## The cat

A small black cat keeps you company. It lives in the download center and walks along the bottom of web pages.

![The cat walks, climbs a rope, eats a fish and naps](docs/images/cat.png)

- **It has its own life.** It walks, sits, naps, climbs ropes at the sides of the page and slides down again.
- **Feed it.** Click the cat and a fish drops down. It walks over and eats it.
- **It stays out of the way.** It hides during screenshots and recording, and sits still if your system asks for less motion.

Two switches at the bottom left of the download center control it:

| Icon | Switch | What it does |
|---|---|---|
| Paw | Pet | Shows or hides the cat |
| Globe | Pet on all pages | When off, the cat stays in the download center |

## More tools

Press `Alt + Shift + S`, or click **Picker** in the panel.

| To do this | Do this |
|---|---|
| Save all images on a page | Click **Save images** |
| Save a streaming video | Play it, right-click it, choose **Download (.mp4)**, then pick a quality |
| Take a screenshot of an area | Drag over the area, then click **Download (.png)** |
| Record what plays next | Click **Record**, pick an area and share the **current tab**. Press Esc to save a WebM |

<details>
<summary>Limits of streams, blobs and recording</summary>

- **Previews.** Thumbnails on video sites are often short clips. Open the video's own page first.
- **Streams (HLS).** Unencrypted videos are saved as MP4 without re-encoding, up to 1 GiB in total. Live, encrypted and DRM-protected streams are not supported. A few formats are kept as TS, which VLC plays.
- **Blobs.** Large files take a few seconds to prepare, so keep the page open. During an ad, Download Anything looks for the longer main video.
- **Recording.** It contains only what plays after you start, with the sound of the whole tab. Keep the tab visible. It suits short clips.

</details>

## Supported websites

| Website | Status | Notes |
|---|---|---|
| YouTube | ✅ | Choice of quality |
| X | ✅ | Choice of quality |
| Facebook, Instagram | ✅ | Public videos, 720p in our tests |
| Threads, TikTok | ✅ | Public videos |
| Twitch clips | ✅ | Saved as MP4 |
| XVideos, XNXX, xHamster | ✅ | Choice of quality |
| Pornhub | ✅ | Saves the quality the player is using |
| Vimeo | 🟡 | Unencrypted videos only |
| Niconico | 🔴 | The tested video was encrypted |

This covers the videos we tested. Websites change, so results can too. See the [compatibility report](docs/site-compatibility.md) and the latest [test report](docs/verification-2.14.0.md) (in Chinese).

## Languages

The extension speaks English, 繁體中文, 简体中文, 日本語 and 한국어. It follows Chrome's language and uses English for all others.

## Privacy

Everything happens on your computer. Download Anything has no server and uploads nothing.

<details>
<summary>What the permissions are for</summary>

- **Access to websites**: to show the download menu and find media. Tabs are checked only while the panel is open.
- **Downloads**: to save, pause, resume, open and delete files.
- **Offscreen**: to save files that exist only inside a web page.
- **Network rules**: to adjust only Download Anything's own requests, such as naming the website a stream belongs to.
- **Storage**: small previews, the source site and the page address of up to 200 downloads stay on your computer. Page addresses from incognito windows are not kept.

</details>

## For AI agents

An agent on your computer can use the same downloader. In Claude Code, install it with these two commands, then ask for a file in your own words:

```
/plugin marketplace add jaylooloomi/download-anything
/plugin install download-anything@download-anything
```

For other agents, point them to [SKILL.md](skills/download-anything/SKILL.md). You can also run the command yourself:

```
node skills/download-anything/scripts/download-anything.mjs list "https://www.nasa.gov/"
node skills/download-anything/scripts/download-anything.mjs save "https://www.nasa.gov/" --quality 1080
node skills/download-anything/scripts/download-anything.mjs images "https://www.nasa.gov/"
```

`list` shows the videos, music and images on a page. `save` downloads one and reports where it is. `images` saves every image on a page into a new folder. All three accept several addresses at once. The command needs Node.js 20 or later and starts a separate Chrome without your sign-ins. Some sites, such as X, also need `--show`.

## For developers

| Path | Contents |
|---|---|
| `manifest.json`, `_locales/` | Settings and five languages |
| `src/background/` | Service worker and blob saving |
| `src/content/` | Right-click menu, picker and cat |
| `src/popup/`, `src/center/`, `src/youtube/` | Panel, download center, YouTube page |
| `src/shared/` | Shared code and styles |
| `skills/download-anything/` | Skill and command for AI agents |
| `tests/`, `tools/`, `docs/` | Tests, build and demo scripts, documents |

The folder runs as it is. To build a ZIP from pinned packages, run `python tools/build.py` with Python 3.11 and Node.js 20 or later. Tests are `node tests/<name>.cjs` and `python tests/offline.py`. They need FFmpeg, and the last one needs Playwright. Third-party licenses are in [NOTICE.md](NOTICE.md), changes in [CHANGELOG.md](CHANGELOG.md).

## License

Download Anything's own code is under the [MIT License](LICENSE): you may use, change and sell it freely, as long as you keep the author's name and a link to this project.

MIT covers only Download Anything's own code. The bundled yt-dlp, Mediabunny, Pyodide and CPython, the font and the NASA pictures keep their own licenses and terms, listed in [NOTICE.md](NOTICE.md) and [licenses](licenses).
