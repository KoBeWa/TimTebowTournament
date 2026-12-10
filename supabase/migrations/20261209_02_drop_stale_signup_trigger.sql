-- The trigger wrote into public.profiles, which no longer exists, so every sign-up failed.
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
