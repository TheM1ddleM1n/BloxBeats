# BloxVibes

A lightweight userscript that embeds a YouTube music player directly into [miniblox.io](https://miniblox.io/). No tabs, no switching — just paste a link and play.

## Features

- YouTube playback via the IFrame API (audio only, hidden player)
- Persistent queue and oEmbed metadata cache via localStorage
- Per-track accent color derived from video ID
- Favorite and repeat controls
- Draggable, fixed-position overlay
- Click-to-seek progress bar
- Supports standard, short, embed, and Shorts YouTube URLs

## Installation

1. Install a userscript manager: [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/)
2. Create a new script and paste the contents of `BloxVibes.js`
3. Save and navigate to `https://miniblox.io/`

## Usage

| Action | How |
|---|---|
| Load a track | Paste a YouTube URL into the input field and press Enter or click the load button |
| Play / Pause | Click the play button |
| Repeat | Click the repeat button to toggle loop mode |
| Seek | Click anywhere on the progress bar |
| Favorite | Click the heart icon while a track is loaded |
| Queue | Click the list icon to expand/collapse the queue |
| Remove from queue | Click ✕ on any queue row |
| Drag player | Click and drag the top bar |

## Supported URL Formats

```
https://www.youtube.com/watch?v=VIDEO_ID
https://youtu.be/VIDEO_ID
https://www.youtube.com/embed/VIDEO_ID
https://www.youtube.com/shorts/VIDEO_ID
```

## Storage

| Key | Contents |
|---|---|
| `bloxbeats-queue` | Serialized queue array |
| `bloxbeats-oembed-cache` | oEmbed title/author cache (capped at 200 entries) |

## Compatibility

Tested on Chrome and Firefox with Tampermonkey. Requires access to `youtube.com` for the IFrame API and oEmbed endpoint — no ad blocker rules should block those domains.

## License

MIT
