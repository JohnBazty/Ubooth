# Frontend architecture

React and React Router handle the home, layouts, booth, editor, and result routes. Vite builds the app and Tailwind supplies the CSS baseline. Lucide supplies UI icons, and the landing page uses a reduced-motion-aware Framer Motion entrance.

`PhotoBoothContext` owns the active browser session. Layouts, frames, filters, and sticker presets live in `src/data`. `PhotoStrip` renders the same photo and decoration state in the editor and result. The CSS filter pipeline affects photos only and interpolates preset strengths. Disposable Camera uses a CSS color treatment in Phase 1.

Uploaded images use browser object URLs. No uploads leave the browser. Route navigation preserves edits while the app is open. Starting over or reloading the page clears the session. On production hosts, configure fallback to `index.html` for client-side routes.

The six built-in sample photos are from a single contact sheet made with built-in ImageGen. The prompt requested a photorealistic six-panel Korean four-cut session featuring two adult friends, a dark teal curtain, knit outfits, and warm analog flash.
