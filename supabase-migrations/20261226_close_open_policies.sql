-- Close three policies that let anyone with the public (anon) key read and
-- change every row: promo codes, push subscriptions and subscriptions.
--
-- They were written for the service role, but were created for every role
-- with `using (true)`. The service role skips RLS anyway, and the website
-- reaches these tables only from its server routes with the service key
-- (lib/supabase-admin.ts), so nothing else needs them.

drop policy if exists "Service role manages promo codes" on public.promo_codes;
drop policy if exists "Service role manages push subs" on public.push_subscriptions;
drop policy if exists "Service role manages subscriptions" on public.user_subscriptions;

-- People still read their own subscription ("Users read own subscription").

-- set_updated_at ran with whatever search_path the caller had.
alter function public.set_updated_at() set search_path = public;
