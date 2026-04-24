-- Execute este SQL no Supabase (SQL Editor) uma única vez
-- Cria a tabela pascom_respostas com RLS permissiva para a dinâmica

create table if not exists public.pascom_respostas (
  id uuid primary key default gen_random_uuid(),
  text text not null check (char_length(text) between 1 and 160),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create index if not exists idx_pascom_status on public.pascom_respostas(status);
create index if not exists idx_pascom_created on public.pascom_respostas(created_at desc);

-- Habilita Realtime
alter publication supabase_realtime add table public.pascom_respostas;

-- RLS: permite insert anônimo (participantes), e select/update/delete para anon (moderação)
-- Em produção com mais usuários, restringir admin a uma role/authenticated
alter table public.pascom_respostas enable row level security;

create policy "anon select" on public.pascom_respostas for select to anon using (true);
create policy "anon insert" on public.pascom_respostas for insert to anon with check (true);
create policy "anon update" on public.pascom_respostas for update to anon using (true) with check (true);
create policy "anon delete" on public.pascom_respostas for delete to anon using (true);
