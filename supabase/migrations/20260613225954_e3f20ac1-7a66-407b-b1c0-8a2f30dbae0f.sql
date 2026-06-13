ALTER TABLE public.pets ADD COLUMN IF NOT EXISTS adopted boolean NOT NULL DEFAULT false;
ALTER TABLE public.pets ADD COLUMN IF NOT EXISTS adopted_at timestamptz;