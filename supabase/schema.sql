-- =====================================================================
--  KORPA – zajednička lista za kupovinu
--  Pokreni CEO ovaj fajl jednom u Supabase: SQL Editor → New query → Run
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- TABELE ----------------------------------------------------

create table if not exists public.lists (
  id          uuid primary key default gen_random_uuid(),
  name        text not null default 'Kupovina',
  code        text not null unique,
  created_at  timestamptz not null default now()
);

create table if not exists public.members (
  list_id    uuid not null references public.lists(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  joined_at  timestamptz not null default now(),
  primary key (list_id, user_id)
);

create table if not exists public.items (
  id               uuid primary key default gen_random_uuid(),
  list_id          uuid not null references public.lists(id) on delete cascade,
  name             text not null,
  category         text not null default 'ostalo',
  qty              text,
  note             text,
  checked          boolean not null default false,
  added_by         uuid default auth.uid(),
  added_by_name    text,
  checked_by_name  text,
  created_at       timestamptz not null default now(),
  checked_at       timestamptz
);
create index if not exists items_list_idx on public.items(list_id);

-- "Pamćenje" proizvoda po listi: sopstveni proizvodi, kategorija, koliko često se kupuje
create table if not exists public.products (
  list_id    uuid not null references public.lists(id) on delete cascade,
  key        text not null,              -- normalizovan naziv (bez kvačica, mala slova)
  name       text not null,
  category   text not null,
  uses       int  not null default 1,
  last_used  timestamptz not null default now(),
  primary key (list_id, key)
);

-- Push pretplate (jedan red po uređaju)
create table if not exists public.push_subs (
  endpoint    text primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  p256dh      text not null,
  auth        text not null,
  created_at  timestamptz not null default now()
);

-- ---------- POMOĆNE FUNKCIJE -----------------------------------------

create or replace function public.is_member(p_list uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where list_id = p_list and user_id = auth.uid());
$$;

-- Nova lista + upis kreatora kao člana
create or replace function public.create_list(p_name text, p_member_name text)
returns public.lists language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_list public.lists;
  chars  text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if auth.uid() is null then raise exception 'Niste prijavljeni'; end if;
  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(chars, 1 + floor(random() * length(chars))::int, 1);
    end loop;
    exit when not exists (select 1 from public.lists where code = v_code);
  end loop;
  insert into public.lists(name, code) values (coalesce(nullif(trim(p_name), ''), 'Kupovina'), v_code)
  returning * into v_list;
  insert into public.members(list_id, user_id, name) values (v_list.id, auth.uid(), trim(p_member_name));
  return v_list;
end $$;

-- Pridruživanje postojećoj listi pomoću koda
create or replace function public.join_list(p_code text, p_member_name text)
returns public.lists language plpgsql security definer set search_path = public as $$
declare v_list public.lists;
begin
  if auth.uid() is null then raise exception 'Niste prijavljeni'; end if;
  select * into v_list from public.lists where code = upper(trim(p_code));
  if v_list.id is null then raise exception 'Ne postoji lista sa tim kodom'; end if;
  insert into public.members(list_id, user_id, name) values (v_list.id, auth.uid(), trim(p_member_name))
  on conflict (list_id, user_id) do update set name = excluded.name;
  return v_list;
end $$;

-- Zapamti proizvod (kategoriju) i povećaj broj korišćenja
create or replace function public.remember_product(p_list uuid, p_key text, p_name text, p_category text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member(p_list) then raise exception 'Niste član liste'; end if;
  insert into public.products(list_id, key, name, category) values (p_list, p_key, p_name, p_category)
  on conflict (list_id, key) do update
     set uses = public.products.uses + 1, name = excluded.name,
         category = excluded.category, last_used = now();
end $$;

-- Samo promena kategorije (bez brojanja korišćenja)
create or replace function public.set_product_category(p_list uuid, p_key text, p_name text, p_category text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member(p_list) then raise exception 'Niste član liste'; end if;
  insert into public.products(list_id, key, name, category, uses) values (p_list, p_key, p_name, p_category, 0)
  on conflict (list_id, key) do update set category = excluded.category, name = excluded.name;
end $$;

-- Sačuvaj push pretplatu ovog uređaja
create or replace function public.save_push_sub(p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Niste prijavljeni'; end if;
  insert into public.push_subs(endpoint, user_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;

create or replace function public.delete_push_sub(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from public.push_subs where endpoint = p_endpoint and user_id = auth.uid();
$$;

revoke all on function public.create_list(text, text)                       from public, anon;
revoke all on function public.join_list(text, text)                         from public, anon;
revoke all on function public.remember_product(uuid, text, text, text)      from public, anon;
revoke all on function public.set_product_category(uuid, text, text, text)  from public, anon;
revoke all on function public.save_push_sub(text, text, text)               from public, anon;
revoke all on function public.delete_push_sub(text)                         from public, anon;
grant execute on function public.create_list(text, text)                    to authenticated;
grant execute on function public.join_list(text, text)                      to authenticated;
grant execute on function public.remember_product(uuid, text, text, text)   to authenticated;
grant execute on function public.set_product_category(uuid, text, text, text) to authenticated;
grant execute on function public.save_push_sub(text, text, text)            to authenticated;
grant execute on function public.delete_push_sub(text)                      to authenticated;
grant execute on function public.is_member(uuid)                            to authenticated;

-- ---------- BEZBEDNOST (RLS) ------------------------------------------
-- Svako vidi i menja SAMO liste čiji je član.

alter table public.lists     enable row level security;
alter table public.members   enable row level security;
alter table public.items     enable row level security;
alter table public.products  enable row level security;
alter table public.push_subs enable row level security;

drop policy if exists lists_select on public.lists;
drop policy if exists lists_update on public.lists;
create policy lists_select on public.lists for select to authenticated using (public.is_member(id));
create policy lists_update on public.lists for update to authenticated using (public.is_member(id)) with check (public.is_member(id));

drop policy if exists members_select on public.members;
drop policy if exists members_update on public.members;
drop policy if exists members_delete on public.members;
create policy members_select on public.members for select to authenticated using (public.is_member(list_id));
create policy members_update on public.members for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy members_delete on public.members for delete to authenticated using (user_id = auth.uid());

drop policy if exists items_all on public.items;
create policy items_all on public.items for all to authenticated
  using (public.is_member(list_id)) with check (public.is_member(list_id));

drop policy if exists products_all on public.products;
create policy products_all on public.products for all to authenticated
  using (public.is_member(list_id)) with check (public.is_member(list_id));

drop policy if exists push_own on public.push_subs;
create policy push_own on public.push_subs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- REALTIME (sinhronizacija uživo) ---------------------------

alter table public.items replica identity full;

do $$
begin
  begin alter publication supabase_realtime add table public.items;    exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.products; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.members;  exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.lists;    exception when duplicate_object then null; end;
end $$;

-- Gotovo ✔
