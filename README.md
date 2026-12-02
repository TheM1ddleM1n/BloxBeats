# BloxVibes

A lightweight userscript that embeds a YouTube music player directly into [miniblox.io](https://miniblox.io/). No tabs, no switching, just paste a link and play!

## Features

- YouTube playback via the IFrame API (audio only, hidden player)
- Persistent queue and oEmbed metadata cache via localStorage
- Per-track accent color derived from video ID
- Favorite and repeat controls
- Draggable, fixed-position overlay
- Click-to-seek progress bar
- Supports standard, short, embed, and Shorts YouTube URLs

## Installation

1. Install this userscript manager: [Tampermonkey](https://www.tampermonkey.net/)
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

Tested on Chrome and Firefox with Tampermonkey. Requires access to `youtube.com` for the IFrame API and oEmbed endpoint, no ad blocker rules should block those domains.

## Known Limitations

- Audio-only playback; the player is hidden and no video is rendered
- Requires the YouTube IFrame API to load successfully, which depends on network access to `youtube.com`
- Queue and metadata cache are stored in `localStorage`, which is subject to per-origin size limits in the browser
- Metadata cache is capped at 200 entries; older entries are evicted first

## Troubleshooting

| Issue | Possible Cause | Fix |
|---|---|---|
| Player does not load | Ad blocker or privacy extension blocking `youtube.com` | Allowlist `youtube.com` and `i.ytimg.com` in your ad blocker |
| Queue not persisting | Browser blocking or clearing `localStorage` | Check browser privacy settings and ensure `localStorage` is enabled for `miniblox.io` |
| Track title shows video ID instead of title | oEmbed request failed or was rate-limited | Reload the page; the title will retry on next load |
| Invalid link error | URL does not match a supported YouTube format | Use one of the supported URL formats listed above |

## Changelog

### 3.6
- Current release

### 3.0
- Added persistent queue with favorite and remove controls
- Added oEmbed metadata caching

### 2.0
- Added draggable overlay
- Added click-to-seek progress bar
- Added per-track accent color

### 1.0
- Initial release
- YouTube playback via IFrame API
- Support for standard, short, embed, and Shorts URL formats

## License

MIT
