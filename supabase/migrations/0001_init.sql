-- KLARFALL – Grundschema
-- Jede Tabelle ist per Row Level Security (RLS) auf die eigene Person beschränkt.
-- Dokumente liegen im privaten Storage-Bucket „documents“ unter <user_id>/<datei>.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Profile & Tarife
-- ---------------------------------------------------------------------------

create type plan_id as enum ('free', 'starter', 'pro');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  plan plan_id not null default 'free',
  plan_since timestamptz not null default now(),
  pending_plan plan_id,
  -- Abrechnungskanal: web (z. B. Stripe), appstore, playstore
  billing_channel text not null default 'web' check (billing_channel in ('web', 'appstore', 'playstore')),
  preferences jsonb not null default '{}'::jsonb,
  onboarding jsonb not null default '{"completed": false}'::jsonb,
  analytics_opt_in boolean not null default false,
  created_at timestamptz not null default now()
);

-- Profil automatisch anlegen
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id);
  insert into public.usage (user_id) values (new.id);
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Nutzung & Kontingente (Monatszeitraum)
-- ---------------------------------------------------------------------------

create table public.usage (
  user_id uuid primary key references auth.users (id) on delete cascade,
  period_start date not null default date_trunc('month', now())::date,
  analyses_used integer not null default 0,
  letters_used integer not null default 0,
  storage_bytes bigint not null default 0
);

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Grenzwerte – müssen mit src/config/plans.ts übereinstimmen
create function public.plan_limit(p plan_id, kind text) returns integer
language sql immutable as $$
  select case kind
    when 'analyses' then case p when 'free' then 5 when 'starter' then 50 else 200 end
    when 'letters'  then case p when 'free' then 3 when 'starter' then 30 else 100 end
  end;
$$;

-- Prüft und verbraucht atomar eine Einheit; setzt den Zähler zum Monatswechsel zurück.
create function public.consume_quota(kind text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  p plan_id;
  u public.usage;
begin
  if uid is null or kind not in ('analyses', 'letters') then
    return false;
  end if;
  select plan into p from public.profiles where id = uid;
  select * into u from public.usage where user_id = uid for update;
  if u.period_start < date_trunc('month', now())::date then
    update public.usage
      set period_start = date_trunc('month', now())::date, analyses_used = 0, letters_used = 0
      where user_id = uid
      returning * into u;
  end if;
  if kind = 'analyses' and u.analyses_used >= public.plan_limit(p, kind) then return false; end if;
  if kind = 'letters' and u.letters_used >= public.plan_limit(p, kind) then return false; end if;
  update public.usage
    set analyses_used = analyses_used + (kind = 'analyses')::int,
        letters_used = letters_used + (kind = 'letters')::int
    where user_id = uid;
  return true;
end;
$$;

revoke all on function public.consume_quota(text) from public;
grant execute on function public.consume_quota(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Fälle, Dokumente, Verträge
-- ---------------------------------------------------------------------------

create table public.cases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 4 and 120),
  category text not null,
  company text not null,
  description text not null default '',
  purchase_date date,
  amount_cents integer check (amount_cents >= 0),
  status text not null default 'neu',
  priority text not null default 'mittel',
  deadlines jsonb not null default '[]'::jsonb,
  events jsonb not null default '[]'::jsonb,
  comments jsonb not null default '[]'::jsonb,
  letters jsonb not null default '[]'::jsonb,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cases_user_idx on public.cases (user_id, updated_at desc);

create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  provider text not null,
  name text not null,
  category text not null,
  monthly_cost_cents integer not null default 0,
  start_date date not null,
  min_term_months integer not null default 0,
  notice_months integer not null default 1,
  renewal text not null default 'monatlich',
  status text not null default 'aktiv',
  cancellation jsonb,
  created_at timestamptz not null default now()
);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  case_id uuid references public.cases (id) on delete set null,
  contract_id uuid references public.contracts (id) on delete set null,
  name text not null,
  kind text not null default 'sonstiges',
  mime_type text not null,
  size_bytes bigint not null,
  storage_path text not null,
  analysis jsonb not null default '{"status": "none"}'::jsonb,
  uploaded_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  href text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  scenario text,
  facts jsonb not null default '{}'::jsonb,
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.usage enable row level security;
alter table public.cases enable row level security;
alter table public.contracts enable row level security;
alter table public.documents enable row level security;
alter table public.notifications enable row level security;
alter table public.conversations enable row level security;

create policy "Eigenes Profil lesen" on public.profiles for select using (id = auth.uid());
create policy "Eigenes Profil ändern" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
-- Tarif und Abrechnungskanal ändert nur der Server (Webhooks mit Service-Rolle), nicht der Client.
-- Spaltenrechte statt Unterabfrage in der Policy (die würde rekursiv RLS auslösen).
revoke update on public.profiles from anon, authenticated;
grant update (first_name, last_name, preferences, onboarding, analytics_opt_in) on public.profiles to authenticated;

create policy "Eigene Nutzung lesen" on public.usage for select using (user_id = auth.uid());

create policy "Eigene Fälle" on public.cases for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Eigene Verträge" on public.contracts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Eigene Dokumente" on public.documents for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Eigene Benachrichtigungen" on public.notifications for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Eigene Unterhaltungen" on public.conversations for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Storage: privater Bucket, Zugriff nur auf den eigenen Ordner
insert into storage.buckets (id, name, public) values ('documents', 'documents', false)
  on conflict (id) do nothing;

create policy "Eigene Dateien lesen" on storage.objects for select
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Eigene Dateien hochladen" on storage.objects for insert
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Eigene Dateien löschen" on storage.objects for delete
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
