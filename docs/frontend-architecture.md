# Frontend architecture

React and React Router handle the home, layouts, booth, editor, result, and account routes. The booth, editor, export, account routes, and the Supabase client SDK load on demand so anonymous visitors on `/` do not download the auth bundle. Vite builds the app, Tailwind supplies the CSS baseline, and Lucide supplies UI icons. The landing page uses a reduced-motion-aware CSS entrance.

`PhotoBoothContext` owns the active browser session. Layouts, frames, filters, and sticker presets live in `src/data`. `PhotoStrip` renders the same photo and decoration state in the editor and result. The CSS filter pipeline affects photos only and interpolates preset strengths; Disposable Camera adds a matching warm-flash radial vignette in preview and subtle vignette + deterministic film grain on export.

Uploaded images use browser object URLs. The booth, editor, and export work locally until a signed-in user chooses to save a strip. Route navigation preserves drafts while the app is open, and users can switch from upload mode back to camera capture from `/layouts` or the top navigation. Starting over or reloading clears the local draft. On production hosts, configure fallback to `index.html` for client-side routes while preserving static assets.

The booth opens the camera only when the user enables it, using a video-only media stream. Camera capture requires HTTPS or localhost. The booth stops the previous stream before switching devices and releases tracks when leaving the booth or turning the camera off. At countdown completion it saves a JPEG frame to the browser session. Filters and mirroring are recorded as editable photo settings. Sample capture stays available if permission or hardware is unavailable.

The result page uses the rendered strip geometry to compose a high-resolution canvas, then generates PNG and JPG downloads in the browser. It applies color filters in software on browsers without Canvas filters. Printing uses the PNG artwork in a print-only layout so the photo strip is printed without app controls and frame colors are contained in the image.

Saving first uploads the photos to a private owner-scoped prefix, then publishes the editor state and file paths in `photobooth_sessions`. Retries use the same row ID and separate upload prefixes so they cannot overwrite or remove another attempt’s files. Reopening downloads the originals for that signed-in owner and restores the editable strip. An edited saved strip can be saved as a new copy, and saved strips can be deleted along with their private stored photos from `/saved`. Sign-in supports account creation, password reset links, and recovery sessions. Signing out clears the in-memory draft and releases its object URLs.

The six built-in sample photos are from a single contact sheet made with built-in ImageGen. The prompt requested a photorealistic six-panel Korean four-cut session featuring two adult friends, a dark teal curtain, knit outfits, and warm analog flash.
