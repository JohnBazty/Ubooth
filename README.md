# Ubooth

## Database

Ubooth uses Supabase project `qoqzhwgtxkmfyngjhrxd`. The database schema is versioned in `supabase/migrations/`.

- `photobooth_sessions` stores layout keys and editor state for saved sessions. Signed-in users can access only their own sessions.
- `photobooth-photos` is a private Storage bucket for JPEG, PNG and WebP files. Store objects under `<user-id>/<session-id>/<filename>` and keep object paths in the session state when needed. Delete a session's files through the Storage API when removing the session.

To deploy pending migrations, authenticate with the Supabase CLI, then run:

```sh
supabase link --project-ref qoqzhwgtxkmfyngjhrxd
supabase db push --dry-run
supabase db push
```
