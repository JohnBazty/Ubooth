# Launching Ubooth

The production build is generated with `npm ci` and `npm run build`. Publish the `dist/` directory over HTTPS. The Vercel configuration handles direct access to app routes and restricts camera access to the app origin. For another static host, configure those same routes to serve `index.html` and preserve normal handling of static assets.

## Production configuration

- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the hosting environment before building. Use the values from the Ubooth project. Keep private keys in Supabase or on a trusted server.
- In Supabase Auth URL Configuration, set the production Site URL and allow the full production `/sign-in` callback URL. Retain the local callbacks needed for development.
- Configure custom SMTP in Supabase Auth and confirm email delivery to an address outside the project team before opening public registration.
- Keep the `photobooth-photos` bucket private with its 10 MB `file_size_limit`, MIME allowlist, and owner policies enabled for Storage and `photobooth_sessions` (including the `layout_key` and `editor_state` size checks). Apply changes directly in the hosted project.

## Production smoke check

On the deployed HTTPS origin, open a deep link and reload it. Try sample capture, photo upload, and camera capture on a phone. Finish a strip, check both downloads, and open the print preview.

With two separate test accounts, verify sign-in, saving, opening a saved strip after reload, and isolation between accounts. Verify public email confirmation once SMTP is configured.
