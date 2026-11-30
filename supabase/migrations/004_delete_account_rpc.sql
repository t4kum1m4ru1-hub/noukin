-- アカウント消去用 RPC 関数（認証済みユーザー本人のデータと auth.users レコードを削除）
CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  target_user_id uuid := auth.uid();
BEGIN
  IF target_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  DELETE FROM public.workout_sessions WHERE user_id = target_user_id;
  DELETE FROM public.muscle_states WHERE user_id = target_user_id;
  DELETE FROM public.machine_history WHERE user_id = target_user_id;
  DELETE FROM public.user_machines WHERE user_id = target_user_id;
  DELETE FROM public.user_profiles WHERE user_id = target_user_id;
  DELETE FROM auth.users WHERE id = target_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;
