-- Monitoramento (painel do ecossistema). Só a service_role toca: RLS ligada e nenhuma policy.
create table if not exists public.eco_config (
  id int primary key default 1 check (id = 1),
  salt text not null, iter int not null,
  auth_hash text not null,          -- SHA-256 da chave de login derivada no navegador; a senha nunca chega aqui
  pub text not null,                -- chave pública do cofre: quem tem só ela consegue guardar, não consegue ler
  priv_cifra jsonb not null,        -- chave privada, cifrada com a senha
  criado_em timestamptz not null default now()
);
create table if not exists public.eco_mapa (
  id int primary key default 1 check (id = 1),
  versao int not null default 1, dados jsonb not null,
  por text not null default 'claude', atualizado_em timestamptz not null default now()
);
create table if not exists public.eco_mapa_hist (
  id bigint generated always as identity primary key,
  versao int not null, dados jsonb not null, por text, em timestamptz not null default now()
);
create table if not exists public.eco_uso (
  peca text primary key, medida text not null, usado numeric not null, limite numeric not null,
  unidade text not null default '', conferido_em timestamptz not null default now()
);
create table if not exists public.eco_credenciais (
  id uuid primary key default gen_random_uuid(),
  peca text not null, rotulo text not null, link text,
  cifra jsonb not null, por text not null default 'dono',
  criado_em timestamptz not null default now()
);
create index if not exists eco_credenciais_peca on public.eco_credenciais (peca);
create table if not exists public.eco_tentativas (
  id bigint generated always as identity primary key, ip text not null, em timestamptz not null default now()
);
create index if not exists eco_tentativas_em on public.eco_tentativas (em);
alter table public.eco_config enable row level security;
alter table public.eco_mapa enable row level security;
alter table public.eco_mapa_hist enable row level security;
alter table public.eco_uso enable row level security;
alter table public.eco_credenciais enable row level security;
alter table public.eco_tentativas enable row level security;
revoke all on public.eco_config, public.eco_mapa, public.eco_mapa_hist, public.eco_uso, public.eco_credenciais, public.eco_tentativas from anon, authenticated;

-- Guarda uma cópia do mapa antes de mudar (no máximo uma a cada 10 min, últimas 100).
create or replace function public.eco_guardar_versao() returns trigger language plpgsql set search_path = public as $$
begin
  if not exists (select 1 from eco_mapa_hist where em > now() - interval '10 minutes') or new.por is distinct from old.por then
    insert into eco_mapa_hist (versao, dados, por) values (old.versao, old.dados, old.por);
    delete from eco_mapa_hist where id <= (select max(id) - 100 from eco_mapa_hist);
  end if;
  return new;
end $$;
drop trigger if exists eco_mapa_versao on public.eco_mapa;
create trigger eco_mapa_versao before update on public.eco_mapa for each row execute function public.eco_guardar_versao();
revoke execute on function public.eco_guardar_versao() from public, anon, authenticated;
