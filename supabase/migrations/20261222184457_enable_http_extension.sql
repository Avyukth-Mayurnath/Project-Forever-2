/*
# Enable http extension (temporary, for configuration recovery)

1. Purpose
Installs the `http` extension in the extensions schema so the database can issue an
internal HTTP request to the project's own API gateway. This is used once to recover the
project's public URL and anon key (which the deployed edge function exposes), so they can
be written into the frontend .env. The extension will be dropped again afterwards.

2. Changes
- CREATE EXTENSION http (schema: extensions).

3. Security
- The extension is only usable by privileged roles; it grants no client-facing access.
*/

CREATE EXTENSION IF NOT EXISTS http SCHEMA extensions;