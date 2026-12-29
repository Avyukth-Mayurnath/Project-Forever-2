/*
# Remove http extension (added temporarily for configuration debugging)

1. Purpose
The `http` extension was enabled solely to attempt internal configuration recovery during
a debugging session. It is no longer needed and is removed to keep the database minimal.

2. Changes
- DROP EXTENSION IF EXISTS http.

3. Security
- No data or policies are affected; the extension owned no user tables.
*/

DROP EXTENSION IF EXISTS http;