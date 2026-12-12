# Separate games on the board

Each game is an independent item on the draggable CRT board, alongside the identity artwork, website and app previews. Zoom into a game to center it and reveal its category, title, description, engine, technologies and optional links **below** its persistent video or poster. Clicking/tapping a game or reaching it with keyboard focus also frames it. Press **1** to frame the first game. Zoom out, drag away, press Escape, or reset Home to return to board exploration. Hover does not reveal the text or open a gallery/modal.

`frontend/src/features/projects/GameShowcaseCard.tsx` is the reusable board item, styled in `board-games.css`. `Board.tsx` expands the game data into individual items. `useBoard.ts` and `frameBoardItem` center the selected game using the existing damped camera. Motion for React reveals the caption. The WebGL scene now uploads video frames and rasterizes the semantic caption through the same glass pass, keeping dots/scanlines fixed and preserving the existing subtle chroma. The old grouped gallery was removed.

## Add a game

Edit the Games project's `games` array in `backend/src/data/portfolio.json`. Each entry uses this shape:

```json
{
  "id": "unique-game-id",
  "boardPosition": { "x": -800, "y": 650, "width": 440, "height": 248 },
  "title": "Your game title",
  "description": "A short description supplied by you.",
  "genre": "Your game genre",
  "engine": "Your game engine",
  "technologies": ["Your technologies"],
  "gameplayVideo": "/assets/games/your-game.mp4",
  "poster": {
    "src": "/assets/games/your-game-poster.jpg",
    "alt": "Description of your poster"
  },
  "projectUrl": "https://example.com/your-game",
  "sourceUrl": "https://example.com/your-source"
}
```

Put media under `frontend/public/assets/games/`. MP4 and WebM are supported through the same video field. Omit missing engine, video, and links; use an empty technologies array until confirmed. Set `placeholder: true` for an entirely provisional game, or `detailsPending: true` for a provided game with unfinished metadata. Entries without video display their poster and a gameplay-pending label when selected. `boardPosition` uses the same 1920-wide design coordinates as the other board items. Give each game its own position and preview dimensions; framing adapts to desktop and portrait screens.

The original platformer is now **Trishool**, per the user's confirmation: a Godot multiplayer platformer about Shiva and Isha collecting fragments and defeating Bhasmasur. Its existing gameplay asset is retained, with its [project link](https://valli81106.itch.io/trishul).

**The Last Lala-Bye** (previously labeled The Last Lullaby) remains a separate poster-based game. Its Godot engine, 3D horror genre, and [project link](https://sammy-ryed.itch.io/the-last-lala-bye) are confirmed. No gameplay video has been fabricated.

**Bald Guys** is a separate Godot 3D multiplayer game with its [project link](https://debriis.itch.io/bald-guys), user-supplied recording and extracted poster. Its 16-second recording is encoded as 1280 × 720 H.264 at 30 fps, without audio and with front-loaded metadata (655,891 bytes). The original remains untouched. It loops the supplied recording; its endpoints are not an authored seamless cut.

**Chukandar** keeps its own board position, official cover, user-supplied gameplay recording, and [itch.io page](https://debriis.itch.io/chukandar). Its 25.78-second recording was encoded to a 1280 × 720, 30 fps H.264 MP4 with no audio and front-loaded metadata (1.37 MB); the original recording is untouched.

**FRICKED** is a separate app at channel 4. Its logo and attendance, marks, and timetable description come from the [repository](https://github.com/Debriis/Fricked); its web-app link is listed in that repository's README.

## Playback and performance

- Video stays mounted across board movement, zoom and caption reveals. `muted`, `loop`, and `playsInline` are enabled; visible previews autoplay unless reduced motion is active or the user pauses them.
- Sources attach only near the board viewport, with `preload="none"`; poster images display during loading. Offscreen, hidden-page and covered videos pause, then resume at their previous time. Selecting one game hides the other mesh items temporarily and pauses their previews without unmounting them.
- Reduced motion removes cinematic transforms/stagger and disables automatic playback. An explicit Play preview control allows watching the video. Autoplay rejection exposes the same play control; a media error keeps the poster and shows an unavailable message.
- Pause/Play remains independently operable by mouse, touch, and keyboard. No hover creates a page or modal, and no hover changes `currentTime`.
- The supplied 1920 × 1080, 18.73-second MP4 is approximately 6.36 MB. Its streaming metadata was moved before the media, verified with an unchanged media SHA-256. It was not recompressed or edited into an artificial seamless cut; the browser loops the supplied clip. Future clips should be exported with matching start/end frames for a truly invisible loop.

For non-fragmented MP4 copies with trailing metadata, the optional dependency-free helper performs the same lossless optimization:

```sh
node frontend/scripts/faststart.mjs frontend/public/assets/games/your-game.mp4
```

Keep original source videos elsewhere. The helper checks the container and media integrity before writing the working copy. For smaller future exports, use H.264 MP4 (or a browser-compatible WebM) with a suitable bitrate and resolution, no audio track, and front-loaded streaming metadata.
