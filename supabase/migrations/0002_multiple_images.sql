-- Migration: multiple images support
-- Rename image_path to image_paths and change type to text[]

-- 1. Drop view that depends on the column
DROP VIEW IF EXISTS public.game_questions;

-- 2. Alter table questions
ALTER TABLE public.questions RENAME COLUMN image_path TO image_paths;
ALTER TABLE public.questions ALTER COLUMN image_paths TYPE text[] USING array[image_paths];
ALTER TABLE public.questions ALTER COLUMN image_paths SET DEFAULT '{}';

-- 3. Recreate view game_questions
CREATE OR REPLACE VIEW public.game_questions AS
  SELECT id, sort_order, difficulty, image_paths
  FROM public.questions
  WHERE is_active = true;

-- 4. Re-grant permissions on the view
REVOKE ALL ON public.game_questions FROM public;
GRANT SELECT ON public.game_questions TO anon, authenticated;
