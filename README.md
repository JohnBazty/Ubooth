# Ubooth

Little Moments is a browser photobooth for making personalized photo strips.

## Frontend

```sh
npm ci
npm run dev
npm run build
```

For sign-in and saved strips, copy `.env.example` to `.env.local` and set your Supabase publishable key. Restart Vite after changing the environment. Use those same environment variables when deploying the app.

See the [roadmap](docs/project-roadmap.md), [frontend architecture](docs/frontend-architecture.md), and [launch guide](docs/launch.md).

## Database

Ubooth uses hosted Postgres in the [Ubooth Supabase project](https://supabase.com/dashboard/project/qoqzhwgtxkmfyngjhrxd). The live database is the source of truth for the schema.

- `photobooth_sessions` stores layout keys and editor state for saved sessions. Signed-in users can access only their own sessions.
- `photobooth-photos` is a private Storage bucket for JPEG, PNG and WebP files. Saved strips store object paths under `<user-id>/<session-id>/<upload-id>/<filename>` and reopen them through authenticated downloads.
- Supabase Auth provides email and password sign-in. Keep email confirmation enabled and configure a custom SMTP provider for public registration. When deploying, add the app's `/sign-in` URL to the project's Auth redirect allowlist.

Manage tables in the [Table Editor](https://supabase.com/dashboard/project/qoqzhwgtxkmfyngjhrxd/editor) and apply SQL changes in the [SQL Editor](https://supabase.com/dashboard/project/qoqzhwgtxkmfyngjhrxd/sql). Database changes take effect in Supabase when applied. GitHub tracks the app and its database documentation.
