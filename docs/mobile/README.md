# Mobile exhibition review

Browser captures from the static exhibition candidate, 23 December 2026. The 3D tour remains scroll driven. A bottom action advances the current chapter. At the end of the gallery the forward arrow continues to the commerce sections.

| Door | Workshop | Family story |
| --- | --- | --- |
| ![Door](door.jpg) | ![Workshop](welcome.jpg) | ![Family story](story.jpg) |

| Choose a room | Gallery | Product details |
| --- | --- | --- |
| ![Room selection](rooms.jpg) | ![Gallery](static390gallery.jpg) | ![Product](static390detail.jpg) |

| Selection | Catalog | Tablet gallery |
| --- | --- | --- |
| ![Selection](static390cart.jpg) | ![Catalog](static390catalog.jpg) | ![Tablet](tablet.jpg) |

## Scope of verification

Chromium with touch emulation and CSS pixel viewports, using local repository assets. Physical devices, Safari, merchant authentication and live checkout remain outside this check. These captures are from the proposed changes, not a production deployment.

- Portrait phones at 320 × 568, 360 × 800, 375 × 667, 390 × 844, 412 × 915 and 430 × 932.
- Landscape phones at 568 × 320, 667 × 375 and 844 × 390.
- Tablet layouts at 768 × 1024, 820 × 1180 and 1024 × 768.
- The static tour test uses the door, workshop, three story chapters, room choice, next and previous artwork, inspection, selection, reservation draft, removal and catalog filter. The 390 × 844 test rotates the viewport twice on the second artwork.
- React retains its own existing sequence of door, chapters and category selection. The test opens a product, adds it to the selection and removes it.
- Both versions passed the interaction checks across the twelve viewport sizes during development. The final rotation and landscape runs include account and checkout shell checks in reservation mode. No message is sent or order placed.

Build the React application first. From the installed tests/qualification directory run `npm run mobile` for the whole matrix or `npm run mobile -- 390 844` for a subset. Run `npm run browser` and `npm run exhibition` for separate locale checks.
