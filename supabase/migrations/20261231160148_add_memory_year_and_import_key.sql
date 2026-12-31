ALTER TABLE public.memories
  ADD COLUMN IF NOT EXISTS memory_year integer,
  ADD COLUMN IF NOT EXISTS import_key text;

ALTER TABLE public.memories
  ADD CONSTRAINT memories_memory_year_check
  CHECK (memory_year IS NULL OR memory_year BETWEEN 1900 AND 2100);

CREATE UNIQUE INDEX IF NOT EXISTS memories_family_import_key_unique
  ON public.memories (family_id, import_key)
  WHERE import_key IS NOT NULL;

COMMENT ON COLUMN public.memories.memory_year IS
  'Year-only precision for memories whose exact date is not known.';

COMMENT ON COLUMN public.memories.import_key IS
  'Stable idempotency key for curated bulk imports.';
