# Verification — current reference rebuild

The local portfolio remains at http://127.0.0.1:5178/. Nothing has been published or deployed.

## Current visual implementation

The default view was rebuilt around the user's reference screenshot, rather than retaining the earlier card layout. It now contains a nearly full-viewport dark CRT, centered 2:1 illustrated identity, a peripheral disc and phone preview, a yellow irregular help sticker, and a green contact sticker. The extra heading, footer controls, project captions, scribble, and hard neon border have been removed from the visible default view. The broadcast ticker is a draggable board item below the initial viewport.

At a measured **1920 × 990** viewport, the CRT bounds were approximately **x 58, y 25, width 1805, height 941**. The central artwork is approximately **851 × 426**; its final horizontal position was adjusted to approximately **x 558**, matching the reference screenshot's composition much more closely. These are layout measurements, not a pixel-perfect assertion.

The illustrated identity now uses original generated grayscale cartoon studio artwork with yellow AYUSH lettering, plus a portrait composition for narrow/tall screens. The asset is shared by the board, startup, and expanded view. Startup shows the full illustration before zooming down into the board; clicking the center reverses that interaction. The expanded view has subtle pointer depth and returns on click or Escape. Dragging does not accidentally open or close it. The previous mascot-wink/frequency UI was removed.

The current board and expanded identity render through a custom two-pass WebGL2 pipeline. A scene framebuffer feeds a GLSL glass shader with nonlinear barrel curvature, radial RGB separation, curved phosphor dots, scanlines, restrained grain, vignette and soft edges. DOM controls retain their semantics. Project/help/contact content uses the readable DOM optics fallback. Rendering is resolution-capped and pauses when hidden or covered by an overlay.

The frontend now uses Next.js 16 with React and Turbopack, replacing Vite at the user’s request to use the reference technologies. Express and shared API contracts remain separate. Dragging now has damped following, velocity-based release momentum, elastic bounds and subtle glass deformation. Pointer coordinates are mapped through the glass distortion for hit-testing and zoom anchoring.

## Automated verification

`npm run check` passed both TypeScript checks and ten automated tests:

- Health/profile/list/detail endpoints, valid content, allowed/disallowed CORS origins, invalid ID, missing project, and missing endpoint responses.
- Repository failure returns a generic consistent 500 without leaking internal details to the client.
- Pointer zoom anchoring.
- Pinch scaling and midpoint translation, including at maximum zoom.
- Tap versus drag threshold.
- Both zoom limits, 45% and 220%.
- Camera follow consistency at 60 and 120 Hz.
- Analytic coast integration at different frame rates.
- Continuous outer-bound resistance.
- Curved-glass pointer mapping.

`npm run build` passed for Express and Next.js/Turbopack, including copying the content JSON into the backend output. The workspace development command remains `npm run dev`.

## Browser verification

The reference was studied live and the rebuilt composition was compared with the supplied reference at the same 1920 × 990 size. Browser checks covered:

- Styled API loading state while connecting.
- Empty projects safely skip startup and show STAY TUNED; three sample records were restored after this check.
- Board composition, asset loading, and original artwork lettering.
- Central-card expansion and return to the board.
- Pointer response in the expanded view; dragging leaves it open.
- Opening by Enter and returning focus to the originating graphic.
- Dedicated help by click and the question-mark key from the expanded view, and the help screen's Home/reset control.
- Page Up from the board wraps to the final sample channel.
- Opening sample channel 1, then navigating to channel 2 with an arrow key.
- The portrait image source and narrow mobile layout, without horizontal overflow.
- Normal contact fallback without invented email, links, or availability.

The earlier backend-failure/retry, empty-project, persisted-shortcut, wheel-limit, Tab focus, and board-drag checks remain relevant; those underlying implementations are retained. Screenshots from the previous visual design are historical and should not be used to assess the current appearance.

## Current WebGL and drag browser checks

The live reference was dragged again to examine how the content follows the pointer. The updated local application was checked at actual browser viewport sizes of **981 × 932** and **1280 × 720**:

- WebGL2 was active for the board and expanded illustration; the GL error status was zero during inspection. No browser console errors or warnings were captured.
- SVG previews initially uploaded as black rectangles; rasterizing them once into a 2D surface before upload fixed the disc and phone textures. The corrected previews were verified visually.
- A drag beginning on the central artwork moved the board and entered the coasting state without opening a dialog. It subsequently settled to idle.
- Wheel zoom reached 220% and 45%; Home restored position and scale.
- Clicking the center expanded the illustration, Escape returned, number 1 opened the games channel, and Right changed to the websites channel.
- Help opened correctly. Switching single-key shortcuts off, reloading, and reopening help preserved OFF. It was restored to ON afterward.
- Tab focused the central illustration and Enter expanded it. Closing restores focus after React removes the inert state; the actual DOM active element was verified as the artwork button.
- No horizontal page overflow occurred in the checked views.

The viewport override did not apply in the current browser session, so a fresh narrow-mobile render of the new GPU version could not be verified. Earlier mobile layout checks refer to the DOM version; do not treat them as a new GPU-device check. Physical multi-touch, reduced-motion OS settings and non-Chromium browsers still need review.

## Remaining limits

- **Not an exact 1:1 copy.** The detailed AYUSH/raccoon illustration is an original personalized replacement; the reference creator's exact artwork, name, projects, and availability were not copied into this portfolio. Generated artwork and prompts are documented in [ARTWORK.md](ARTWORK.md).
- The reference's nonlinear image distortion and precise animation physics remain approximations. Frame geometry and startup/expansion were compared visually, but a pixel-diff or measured animation-timing audit was not performed.
- The three projects remain explicitly labeled samples. The left/right board previews are original placeholder representations.
- Physical touch/pen hardware, a real multi-touch pinch, Safari/Firefox, assistive-technology sessions, and an OS-level reduced-motion session remain unverified. Reduced-motion branches are implemented in CSS, the camera, shader and Web Animations API, and pinch geometry is unit tested.
- Contact says “LET’S TALK” rather than inventing an “OPEN TO WORK” availability claim.
- The identity lettering is baked into the optimized JPEGs. Changing the name/role in the illustrated image requires replacing or regenerating the assets.

## Current GPU screenshot

![WebGL board at 1280 × 720](screenshots/webgl-board.jpg)

## Earlier composition screenshots

![Current board at reference size](screenshots/reference-rebuild-board.jpg)

![Expanded identity](screenshots/reference-rebuild-expanded.jpg)

![Mobile board](screenshots/reference-rebuild-mobile.jpg)

## Cursor drift update

Added a damped whole-screen translation toward a fine-pointer cursor, capped at 6px horizontally and 4px vertically. Browser inspection verified leftward and rightward response with the board camera at its reset transform. A drag still moved the board without opening a dialog; opening help removed the screen translation. No console errors or warnings were recorded. Type checks, all ten existing tests and the frontend production build passed. Touch and reduced-motion exclusion are implemented but were not exercised with physical devices or OS settings in this update.

### Fixed-frame refinement

Cursor drift now targets only `.crt-picture`, leaving the CRT glass, borders and corner stickers stationary. Maximum travel increased to 11px horizontally and 7px vertically. Browser checks at left and right pointer positions returned identical frame bounds while the picture translation changed direction. Frontend TypeScript validation passed.

### Hold zoom and increased cursor sensitivity

Mouse/pen press now animates a separate visual zoom multiplier to 0.95 around the grabbed point; release returns it to 1 without changing the logical camera zoom. Browser checks observed the release transition and confirmed restoration at both 100% and 118% zoom, no dialog after dragging, and successful artwork opening. The frame transform stayed empty. Cursor travel is now 15px by 10px with follow rate 9. All 11 tests and TypeScript checks passed; the added test verifies anchor preservation and original camera/zoom restoration. Reduced-motion and touch exclusions are implemented but were not tested on physical hardware in this update.


The later red/blue edge-glow experiment was reverted at the user’s request. The previous chromatic shader and intensity (0.0022) are restored; cursor motion and hold zoom are retained.

### Stationary glass dots

Separated immutable curved-glass coordinates from the picture coordinates deformed by drag. Phosphor dots, scanlines and glass clipping now use the immutable coordinates, so pull motion cannot displace the texture or rim. Browser drag/reset smoke check passed with WebGL error 0 and no console warnings/errors. Frontend TypeScript validation passed.

### Rounded glass edge

Replaced the shader's separate horizontal/vertical edge fades with one rounded aperture measured in glass pixels. The rim shading follows the same rounded distance, producing a soft continuous corner instead of a boxy inner edge. Curvature, chroma (0.0022), stationary dots/scanlines and all motion settings are unchanged. No colored edge glow was added. Frontend TypeScript and the full production build passed. After a full browser reload, WebGL2 reported error 0 with no console warnings/errors; artwork expansion, Escape return with focus restoration, board dragging and Home reset passed. Physical mobile and alternate-browser checks remain outstanding.

![Rounded glass edge](screenshots/rounded-glass-edge.png)

### Zoom into projects and themed details

Inward wheel zoom over a project preview opens its details at 205% logical zoom. Keyboard zoom targets the screen center; pinch entry is deferred until all fingers release. Dragging and temporary press depth do not trigger entry. Returning keeps the camera and focus on the preview, and entry stays disabled until zooming below 180% or resetting Home. These thresholds live in `animations/settings.ts`.

Each project can set `detailTheme` to `dark` (default), `paper`, or `mint` in `backend/src/data/portfolio.json`. The three samples use these themes in order. Detail artwork is larger, text uses contrasting colors, and the fixed frame/stickers remain in place. No personal or reference project content was added.

Both TypeScript checks, all 11 existing tests and the production build passed. Browser checks verified wheel entry into the website sample, paper background, Escape/focus restoration, suppression of repeat entry, Home rearming, and Next navigation changing to the mint app theme. Physical pinch and pen testing remain outstanding.

![Paper project stage](screenshots/project-paper-stage.png)

### Zoom into the Ayush illustration

The shared zoom-entry target now includes the central identity illustration. Inward zoom to 205% over it invokes the existing expansion animation, aligning the artwork to fill the fixed CRT. The same wheel, center-keyboard and deferred-pinch paths, rearming guard, reduced-motion handling, and original click/Escape behavior are retained. Frontend TypeScript and production build passed. A browser wheel gesture opened the expanded identity; the full-screen alignment and Escape return with focus restoration were verified. Physical pinch remains unverified.

![Zoomed identity filling the CRT](screenshots/identity-zoom-fill.png)

### Interactive Games video gallery

The Games channel now renders a reusable data-driven `GameShowcaseCard` gallery instead of its single static detail image. Motion for React provides restrained card scaling, video-only cinematic zoom, a darkening overlay, and staggered details. Hover/focus/tap reveals remain inside the card; no new page or dialog is opened by a card reveal. The rest of the board and CRT are retained.

The user confirmed that the supplied platformer MP4 and The Last Lullaby poster are separate games. The video uses the provisional title Untitled game and pending metadata; The Last Lullaby uses its supplied poster text and explicitly awaits gameplay/engine/technologies. A third card is a labeled placeholder. The original 6.36 MB, 1920 × 1080, 18.73-second clip was losslessly optimized for streaming metadata placement; encoded media integrity was verified. It loops as supplied, without claiming its endpoints form an invisible edit.

Verification completed:

- Both TypeScript checks and all 11 automated tests passed. Local-network permission was needed for the two API tests, as in earlier runs.
- Final production build passed. One prior attempt hit Windows EPERM creating a generated Next.js directory; retry with filesystem permission succeeded.
- Chromium preview played the MP4, muted, inline, and looping, with no console warnings/errors.
- In-card reveal advanced the same video source from 12.19 to 13.16 seconds without pausing. Moving away collapsed the details while playback continued. The existing channel remained the only dialog and the URL stayed unchanged.
- Tab focused the reveal control and exposed details while video playback continued. Pause/Play controls paused and resumed from the current position.
- At a measured 390 × 844 viewport, the gallery used one column and document width stayed 390px. Scrolling the first card fully out of view paused its video at 3.26 seconds; scrolling back resumed around 3.51 seconds. The temporary viewport override was reset.
- Poster, missing-video labels, and placeholder cards displayed correctly. A matching platformer poster was captured from the supplied clip.

Physical touch tap, pen, OS-level reduced-motion, autoplay rejection, media-failure recovery and Safari/Firefox remain unverified. The code implements touch-specific tap toggling (including hybrid devices), reduced-motion poster-first/manual-play behavior, lazy source attachment, hidden-page pause, and poster/error fallback. See [GAMES.md](GAMES.md) for adding media and game data.

![Games gallery default](screenshots/games-default.png)

![Games gallery in-card reveal](screenshots/games-hover.png)

### Separate game mesh and scroll-revealed captions (supersedes gallery)

Removed the grouped Games gallery. Every game in the content array now has its own `boardPosition` and persistent preview on the original draggable mesh. Zoom entry centers only that game and reveals category, title, description, engine/technologies and optional controls **below** the media. Hover alone leaves labels hidden. Click/tap/keyboard focus can also frame an individual game; shortcut 1 frames the first game. Zoom-out, Escape, dragging away and Home restore exploration. There is no project dialog or route change for these game interactions.

The WebGL scene now accepts live video textures and cached semantic-text textures, so captions/video receive the original curved glass and subtle chroma while the dots, frame, glass and stickers remain fixed. Video elements stay mounted across framing and text reveal. Nonselected items are hidden while a game is framed and their videos pause. The grouped-gallery screenshots above are historical.

Browser verification covered three independent board previews; inward wheel entry into both the platformer and The Last Lullaby; readable captions below each; zero dialogs; continuous gameplay during selection; pause/play controls through curved-glass hit testing; zoom-out, Escape, drag-away and Home; shortcut 1; and pausing the platformer when the poster game is selected. GPU error stayed 0. At an actual 390 × 844 viewport the selected gameplay and caption fit without horizontal document overflow; board-size observation correctly reframed it when returning to desktop. The viewport override was reset. Physical touch/pinch, pen, reduced-motion OS settings, fallback rendering and non-Chromium browsers remain unverified in this update.

Both TypeScript checks and all 12 tests passed, including new desktop/portrait camera-framing coverage. The final production build passed. One attempt encountered the previously observed Windows EPERM creating a generated Next.js folder; retry with filesystem permission succeeded.

![Independent game board items](screenshots/separate-game-mesh.png)

![Scroll-revealed game caption](screenshots/lullaby-scroll-reveal.png)
# November 2, 2026 — content-following dots and new work

- Changed dots to follow the board camera in WebGL and the canvas fallback. This supersedes the earlier stationary-dot behavior; glass curvature, scanlines, frame, and subtle chromatic tuning remain unchanged.
- Added FRICKED as channel 4 with its official logo, repository, README-listed web app, and attendance/marks/timetable description.
- Replaced the future-game placeholder with Chukandar, its official cover, itch.io link, and optimized user-supplied gameplay clip. Existing games remain separate.
- Both TypeScript checks and all 12 automated tests passed. API tests required localhost networking outside the sandbox.
- Production build passed. Browser checks showed WebGL error 0, dot camera translation changing after drag, scale reaching 2.2 during game framing, FRICKED details/links, and Chukandar playing muted/looping/inline while its text was visible. Other game previews paused during focused-game display.
- Physical touch/pen, OS reduced-motion behavior, and cross-browser checks remain unverified for this update.


## November 3, 2026 — remove samples and correct dot layering

Removed the broadcast ticker, Internet Playground, and Pocket Pause. FRICKED and all three games remain. The scene framebuffer now retains content coverage in its alpha channel; the glass shader composites moving dots only behind that coverage. Separate alpha blending preserves transparent image and text edges. The DOM fallback texture is also below the picture. Both TypeScript checks, all 12 tests, and the production build passed. After a full browser reload, the board contained no ticker or removed sample cards, and WebGL reported error 0. Screenshot: screenshots/clean-board-background-dots.png.

## November 3, 2026 — side-only color fringe

Inspected the reference site's public CRT bundle: it uses weighted multichannel sampling for soft lateral color fringes, with radial distance controlling spread. Implemented an independent five-tap horizontal spectrum in our glass shader, gated only by horizontal screen position (outer 22% on each side, progressively stronger towards the edge). The added displacement has no vertical component or top/bottom trigger. Original chroma remains 0.0022; sideFringe is independently tunable at 0.032. Reduced motion disables the added fringe. No frame glow was added. This effect runs in WebGL; DOM fallback retains its existing subtle signal effect.

Frontend TypeScript passed. Browser full reload showed GPU error 0, clean console, visible left/right content smearing and a sharp central illustration. Proof: screenshots/side-only-fringe.png. Physical mobile GPU performance and cross-browser behavior remain unverified.

## November 4, 2026 — shared hover and opening composition

Every board preview (Ayush, FRICKED, and all three games) now has a stronger, slower continuous hover shiver: 1.1 seconds, up to 3.5 CSS pixels, mouse/pen hover only, suppressed during press/drag and reduced motion. Hover reveals category above and title below. Clicking, keyboard activation, or deliberate inward zoom frames the item in the CRT and reveals description and existing links underneath; FRICKED no longer opens the old project dialog from the board or channel shortcut. Back and Escape restore the saved camera and focus the board. Game videos remain mounted.

BoardItemCaption shares the labels and opening animation. A small original SVG burst sits behind the title only, expands and fades once over 0.9 seconds. Text receives a dark outline in the GPU renderer for readability during the burst. Dots remain behind scene content and side-only fringe tuning is preserved. Startup artwork remains unchanged.

Both TypeScript checks and all 12 tests passed. The production build passed. Lint returned no errors, with existing React hook/ref warnings. Browser checks: all three item kinds opened inline, Back/Escape returned correctly, mouse hover reported an infinite 1.1-second animation, opening frames showed the title burst, selected Chukandar played while other video paused, WebGL error stayed 0, and a 390 x 844 viewport had no horizontal overflow. Responsive override was reset. Physical touch, pen and OS reduced-motion behavior remain unverified.

Screenshots: screenshots/hover-labels-shiver.png, screenshots/fricked-shared-layout.png, screenshots/title-burst-opening.png, screenshots/shared-layout-mobile.png.

## November 4, 2026 — Ayush exception and burst removal

Removed the comic burst asset, title pop keyframes and special GPU burst handling at the user's request. Games and apps retain the reference-style composition: category above, preview centered, title and description below. The main Ayush illustration is excluded from those captions and once again opens its existing full-CRT illustration view. Continuous hover shiver remains on all board previews. Frontend TypeScript passed; browser checks confirmed the Ayush expansion and Escape return path.

## November 4, 2026 — Poppins and simpler project controls

Removed the project Back button. Escape, zoom-out, pinch-out and drag behavior remain. Self-hosted official Google Fonts Poppins Regular, Medium and ExtraBold with its OFL license. Project captions now use Poppins throughout: desktop title 48px, category 22px and description 20px, with smaller responsive sizes on mobile. No new decorations or content were added; the main Ayush view is unchanged. The CRT text cache now tracks font readiness so downloaded fonts replace its initial fallback raster.

Frontend TypeScript and production build passed. Browser verified Poppins loaded, no .board-back element, WebGL error 0, and Escape return. At 390 x 844, enlarged text remained readable and horizontal overflow was false; viewport override reset. Screenshots: screenshots/poppins-project-no-back.png and screenshots/poppins-project-mobile.png.

## December 11, 2026 — dim halftone star background

Added the user's supplied ascii-art.png as /assets/star-background.png. The pattern tiles across the portfolio with a faint outer layer and a 12% opacity CRT scene layer. Inside the CRT it follows board pan and zoom and is composited before previews, videos, and labels. Replaced the former background dot lattice; fixed glass, scanlines, frame, shiver, and side fringe remain. The DOM/canvas fallback uses the same dim tiled asset below content. No new animation or dependency was introduced.

Frontend TypeScript and production build passed. Browser checks showed the default board and selected Bald Guys view with visible dim stars, unobscured media and readable text, WebGL error 0 and no console errors. Physical mobile and non-WebGL fallback rendering were not freshly exercised. Screenshot: screenshots/dim-star-game-background.jpg.

## December 11, 2026 — soften star repeat boundaries

Replaced hard image repeats with 16% feathered edges and overlapping tiles, including the canvas fallback. Background strength reduced from 12% to 7.5%; outer artwork uses one faint, masked cover image instead of a separate repeating grid. Components remain drawn over the pattern. Frontend TypeScript passed. Browser full reload confirmed smooth background joins and WebGL error 0. Screenshot: screenshots/blended-star-background.jpg.

## December 11, 2026 — complete stars only

Stopped repeating the supplied photograph because it contains cropped stars. A small authored halftone SVG now renders as individual complete stars, placed with safe margins inside the CRT. Shared starField geometry drives WebGL and canvas fallback and limits zoom-related size changes so no star is cut by the viewport. Removed the cropped exterior image and obsolete feathered-tile path. Stars remain dim and behind scene components. TypeScript and production build passed; browser reload showed complete stars and WebGL error 0. Screenshot: screenshots/full-star-background.jpg.

## December 12, 2026 — responsive board composition

The complete-star experiment above was subsequently reverted at the user's request; the feathered image background remains. Mobile board previews now use separate two-column positions, with row spacing calculated from the tallest preview. The portrait Ayush illustration has its own clear central area. On short phones, project rows begin below the initial view and remain reachable by dragging. Mobile vertical drag bounds expand with additional rows. Desktop positions, background, shiver, zoom and project interactions are preserved.

Frontend TypeScript and production build passed. Browser checked 390 x 844 and 320 x 568, no horizontal page overflow, separate previews, game opening/Escape return, and dragging to project rows on the compact phone. Physical touch remains to be checked on a device.


## December 12, 2026 — Beyond Basic, CodeGrade AI and RentalCo

Added three separate data-driven board items with supplied links and content. Beyond Basic and RentalCo use reusable three-phone previews which fan on hover/focus/selection. RentalCo screens were exported from the supplied Figma file; other screenshots came from the user. See PROJECT-PREVIEWS.md for provenance and regeneration. No reference artwork was copied. WebGL now respects contain proportions and browser text line breaks, avoiding clipped hyphenated captions. Mobile focused items sit slightly higher with more caption space.

Backend/frontend TypeScript and production build passed; all 12 tests passed with localhost access. Targeted oxlint reported zero errors and three existing Board hook/ref warnings. Browser verified all new assets loaded, new project links, selected phone stacks, CodeGrade screenshot, Escape return and mobile captions at 390 x 844. All eight project/game items plus Ayush had no intersecting layout bounds and no horizontal page overflow. WebGL error remained 0. Physical touch still needs device testing.


## December 12, 2026 — board rhythm, bounded zoom and selectable phone cards

Compared the live inspiration's sparse board composition and the supplied stacked-screen reference. Centered the board origin, reduced Ayush's desktop width to 36vw, aligned supporting items to shared row/column centers, reduced oversized game/desktop previews and increased vertical separation. Mobile previews use 34vw widths with 72px row spacing. The 80% minimum zoom replaces 45%, and normalized wheel steps are capped to prevent jumps. Existing pan, press depth, cursor drift and shiver remain.

Beyond Basic and RentalCo side phones now select the front screen on click/tap, with Left/Right keys and accessible side controls. Media stays in the same project view. Phone source frames are upright so every screen can move into the front slot. Browser verified mouse selection, keyboard cycling, mobile selection, Escape return, repeated wheel events stopping at exactly 0.8, no mobile item intersections/overflow, and GPU error 0. TypeScript/build and all 13 tests passed. Physical touch remains unverified.

## December 12, 2026 — Ankit Trading Company

Added the local-business website as channel 8 with supplied Home/About/Materials screenshots, selectable phone mockups and live link. Appended a spaced desktop row and reused automatic mobile positioning. Pan bounds now account for all board content on desktop as well as mobile, keeping additional rows reachable at every zoom level.

Production build/TypeScript and all 13 tests passed. Browser verified desktop and phone framing, loaded screenshots, side-screen selection, exact live link, no horizontal page overflow and WebGL error 0. No sales metrics or unprovided technologies were added.


## December 12, 2026 — larger reference-inspired preview scale

Increased phone stacks from 300 x 420 to 390 x 546, game previews to 440 x 248 (poster 384 x 305), FRICKED to 300 square, and CodeGrade to 480 x 250. Main artwork now uses 40vw desktop width. Portrait board previews use 40vw with a 200px cap, with the existing automatic row spacing. Focused desktop media uses up to 50% viewport height. The 80% zoom floor, spacing coordinates and all interactions are preserved.

Compared live reference and local screenshots after reconnecting the browser. Browser checked enlarged desktop board, portrait layout with no intersecting item bounds/horizontal overflow, and Ankit's long title, description and link in phone and compact desktop detail views. WebGL error 0. Viewport overrides did not always equal requested CSS dimensions, so no exact device/pixel-match claim is made. Production build/TypeScript and all 13 tests passed.


## December 12, 2026 — staggered board arrangement

Replaced aligned desktop columns with alternating rows: previews sit over the gaps in neighboring rows (half-column offsets), with Ayush centered in the middle row. Current preview sizes, 80% zoom floor, captions and interactions are unchanged. Mobile placement alternates pairs and centered items, with per-row heights retained for safe spacing as projects are added.

Production build and TypeScript passed. Browser screenshots confirmed offset desktop rows, with no intersecting board-item bounds on desktop or portrait mobile and no mobile horizontal page overflow. WebGL error 0.


## December 12, 2026 — three rows around centered Ayush

Removed the fourth desktop row. Top: Beyond Basic, FRICKED and Ankit Trading Company. Middle: Trishool, Ayush, RentalCo. Bottom: CodeGrade AI, The Last Lala-Bye, Bald Guys, Chukandar. Staggered half-column spacing is retained. Mobile now uses the same three logical rows, with outer items reached by horizontal board panning rather than extra vertical rows. Row clearance accounts for the tallest preview; sizes, zoom and interactions remain.

Production build/TypeScript passed. Browser confirmed three row centers on desktop and mobile, Ayush centered to within cursor-drift tolerance, no mobile item-bound intersections or horizontal page overflow, and GPU error 0.


## December 12, 2026 — iPhone finish and rounder rectangles

Regenerated Beyond Basic, RentalCo and Ankit phone screens with a slim rim, rounded edge-to-edge glass and an inset Dynamic Island. FRICKED now uses its supplied logo in the same frame, without fabricating app UI. Phone stack switching and the three-row composition remain. Rectangular board previews, including Ayush, now use 24px corners; WebGL reads the DOM radius and applies it at the rendered scale.

Production build/TypeScript passed. Inspected generated phone art and browser-selected RentalCo/Trishool, verified side-screen switching, all phone assets loaded, computed 24px radius, and WebGL error 0.

## Connect view CRT rendering

The connect/about stage now uses its own instance of the existing CRT renderer and shared glass shader. It composites the live React Bits portrait canvas, colored SVG icons, and DOM-measured link text, while retaining the DOM for accessible links and pointer/keyboard input. The main board renderer pauses while this stage is open. The black scene is opaque so the board texture does not bleed through. Scrolling content is separate from the fixed CRT canvas; the portrait keeps its bottom fade. Close stays above the optical layer.

Verified desktop rendering, narrow-screen scrolling, portrait reveal, and return-to-board restoration with WebGL error 0 and no browser console errors. Frontend TypeScript, production build, targeted lint, and all 13 regression tests passed. Physical touch/pen and other browsers remain unverified.
