# Ubooth

Little Moments is a browser photobooth for making personalized photo strips.

## Frontend

```sh
npm ci
npm run dev
npm run build
```

See the [roadmap](docs/project-roadmap.md) and [frontend architecture](docs/frontend-architecture.md) for the Phase 1 scope and implementation details.

## Database

Ubooth uses hosted Postgres in the [Ubooth Supabase project](https://supabase.com/dashboard/project/qoqzhwgtxkmfyngjhrxd). The live database is the source of truth for the schema.

- `photobooth_sessions` stores layout keys and editor state for saved sessions. Signed-in users can access only their own sessions.
- `photobooth-photos` is a private Storage bucket for JPEG, PNG and WebP files. Store objects under `<user-id>/<session-id>/<filename>` and keep object paths in the session state when needed. Delete a session's files through the Storage API when removing the session.

Manage tables in the [Table Editor](https://supabase.com/dashboard/project/qoqzhwgtxkmfyngjhrxd/editor) and apply SQL changes in the [SQL Editor](https://supabase.com/dashboard/project/qoqzhwgtxkmfyngjhrxd/sql). Database changes take effect in Supabase when applied. GitHub tracks the app and its database documentation.
