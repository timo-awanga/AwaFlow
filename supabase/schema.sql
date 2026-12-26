-- AwaFlow schema. Run once in the Supabase SQL Editor (or `supabase db push`).
-- Guest data never reaches this database; it is migrated by the app after sign-up.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 40),
  role text not null default 'user' check (role in ('user', 'admin')),
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  cycle_length int not null default 28 check (cycle_length between 21 and 45),
  period_length int not null default 5 check (period_length between 2 and 10),
  ai_context boolean not null default false,          -- explicit consent to share a records summary with Awanga AI
  created_at timestamptz not null default now()
);

create table public.periods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  start_date date not null,
  end_date date,
  created_at timestamptz not null default now(),
  check (end_date is null or (end_date >= start_date and end_date - start_date <= 14)),
  unique (user_id, start_date)
);

create table public.checkins (                         -- daily mood, energy, sleep, symptoms, note
  user_id uuid not null references public.profiles (id) on delete cascade,
  date date not null,
  mood smallint check (mood between 1 and 5),
  energy smallint check (energy between 1 and 5),
  sleep_hours numeric(3,1) check (sleep_hours between 0 and 24),
  symptoms text[] not null default '{}',
  note text check (char_length(note) <= 500),
  updated_at timestamptz not null default now(),
  primary key (user_id, date)
);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) <= 8000),
  created_at timestamptz not null default now()
);

create table public.ai_usage (                         -- counts only, never message text; written by the Edge Function
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles (id) on delete set null,
  tokens_in int not null default 0,
  tokens_out int not null default 0,
  created_at timestamptz not null default now()
);

create index on public.periods (user_id, start_date);
create index on public.ai_messages (user_id, created_at);
create index on public.ai_usage (user_id, created_at);
create index on public.checkins (updated_at);

-- Role helpers. SECURITY DEFINER avoids policy recursion; the role is read from the database, never the client.
create function public.my_role() returns text language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;
create function public.is_admin() returns boolean language sql stable security definer set search_path = public
as $$ select coalesce(public.my_role() = 'admin', false) $$;

-- Create a profile whenever someone signs up.
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public
as $$ begin
  insert into public.profiles (id, display_name) values (new.id, nullif(left(new.raw_user_meta_data ->> 'display_name', 40), ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Row Level Security: users reach only their own rows. Admins get NO policy on health tables.
alter table public.profiles enable row level security;
alter table public.periods enable row level security;
alter table public.checkins enable row level security;
alter table public.ai_messages enable row level security;
alter table public.ai_usage enable row level security;   -- no policies: only the service role (Edge Function) and admin functions touch it

create policy "own profile read" on public.profiles for select using (id = auth.uid());
create policy "own profile update" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and role = public.my_role());          -- users cannot promote themselves
create policy "own periods" on public.periods for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own checkins" on public.checkins for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own messages" on public.ai_messages for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Admin functions: aggregate numbers and account details only.
create function public.admin_stats() returns json language plpgsql stable security definer set search_path = public
as $$ begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return json_build_object(
    'total_users', (select count(*) from profiles),
    'new_7d', (select count(*) from profiles where created_at > now() - interval '7 days'),
    'new_30d', (select count(*) from profiles where created_at > now() - interval '30 days'),
    'active_7d', (select count(distinct user_id) from checkins where updated_at > now() - interval '7 days'),
    'checkins_total', (select count(*) from checkins),
    'periods_total', (select count(*) from periods),
    'ai_requests_7d', (select count(*) from ai_usage where created_at > now() - interval '7 days'),
    'ai_tokens_7d', (select coalesce(sum(tokens_in + tokens_out), 0) from ai_usage where created_at > now() - interval '7 days'),
    'signups_14d', (select json_agg(json_build_object('day', d::date, 'n', (select count(*) from profiles where created_at::date = d::date)) order by d)
                    from generate_series(current_date - 13, current_date, interval '1 day') d));
end $$;

create function public.admin_users() returns table (id uuid, email text, display_name text, role text, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$ begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query select p.id, u.email::text, p.display_name, p.role, p.created_at from profiles p join auth.users u on u.id = p.id order by p.created_at desc limit 200;
end $$;

create function public.admin_set_role(target uuid, new_role text) returns void language plpgsql security definer set search_path = public
as $$ begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if target = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if new_role not in ('user', 'admin') then raise exception 'invalid role'; end if;
  update profiles set role = new_role where id = target;
end $$;

revoke all on function public.admin_stats(), public.admin_users(), public.admin_set_role(uuid, text) from public, anon;
grant execute on function public.admin_stats(), public.admin_users(), public.admin_set_role(uuid, text) to authenticated;

-- Make yourself the first admin (run in the SQL editor, which bypasses RLS):
--   update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');

-- RESERVED, NOT IMPLEMENTED: AwaConnect (adults-only couples feature). Future tables such as age_assurance,
-- connection_requests, connections, shared_permissions, blocks and reports will be added as a separate migration.
