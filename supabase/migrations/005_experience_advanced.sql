-- 経験レベルに 'advanced' (上級) を追加
ALTER TABLE public.user_profiles
  DROP CONSTRAINT IF EXISTS user_profiles_experience_check;

ALTER TABLE public.user_profiles
  ADD CONSTRAINT user_profiles_experience_check
  CHECK (experience IN ('beginner', 'intermediate', 'advanced'));
