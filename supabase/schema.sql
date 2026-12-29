-- Ejecuta este archivo una vez en Supabase: SQL Editor > New query > Run.

create table public.movimientos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  fecha date not null,
  concepto text not null default '' check (char_length(concepto) <= 120),
  categoria text not null,
  medio text not null,
  valor bigint not null check (valor > 0 and valor <= 999999999999),
  creado_en timestamptz not null default now()
);
create index movimientos_usuario_fecha on public.movimientos (user_id, fecha);

-- Un tope vale desde su mes en adelante, hasta que haya otro más reciente.
create table public.topes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  categoria text not null,
  mes text not null check (mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  valor bigint not null check (valor >= 0 and valor <= 999999999999),
  primary key (user_id, categoria, mes)
);

-- Cada persona solo puede ver y cambiar sus propios datos.
alter table public.movimientos enable row level security;
alter table public.topes enable row level security;

create policy "solo mis movimientos" on public.movimientos
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "solo mis topes" on public.topes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.movimientos, public.topes from anon;
grant select, insert, update, delete on public.movimientos, public.topes to authenticated;
