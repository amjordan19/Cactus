# Cactus database (Supabase)

The app talks to Supabase with the public URL and publishable key in
`src/lib/backend.ts`. Who can read or change what is decided only by the
row-level security in these migrations.

To set up or update the database, paste each file in `migrations/` (in order)
into the Supabase SQL editor and press Run. Every file is safe to run again.

Set `NEXT_PUBLIC_BACKEND=off` to run the app on device data only (the
single-file mockup does this).
