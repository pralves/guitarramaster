-- Guitarra Master · Fase 1: perfis, cursos, aulas, assinaturas e interação.
create schema if not exists privado;
revoke all on schema privado from public;
grant usage on schema privado to anon, authenticated, service_role;

create type public.papel_usuario as enum ('aluno', 'professor', 'admin');
create type public.formato_curso as enum ('gravado', 'ao_vivo', 'hibrido');
create type public.status_curso as enum ('rascunho', 'em_aprovacao', 'publicado', 'recusado', 'encerrado');
create type public.periodicidade as enum ('mensal', 'anual');
create type public.status_assinatura as enum ('pendente', 'ativa', 'suspensa', 'cancelada');

create function privado.tg_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

-- ---------- perfis ----------
create table privado.admins_iniciais (email text primary key);
-- Os e-mails dos primeiros administradores são gravados direto no banco, fora do repositório:
-- insert into privado.admins_iniciais values ('email@exemplo.com');

create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  nome text not null default '' check (length(nome) <= 120),
  telefone text check (length(telefone) <= 30),
  estado text check (estado ~ '^[A-Z]{2}$'),
  instrumento text check (length(instrumento) <= 60),
  data_nascimento date check (data_nascimento > '1900-01-01'),
  responsavel_nome text check (length(responsavel_nome) <= 120),
  aceita_novidades boolean not null default false,
  aceite_termos_em timestamptz,
  papel public.papel_usuario not null default 'aluno',
  bloqueado boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger perfis_upd before update on public.perfis for each row execute function privado.tg_updated_at();

create function privado.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis p where p.id = (select auth.uid()) and p.papel = 'admin' and not p.bloqueado) $$;
create function privado.is_professor() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis p where p.id = (select auth.uid()) and p.papel in ('professor','admin') and not p.bloqueado) $$;
create function privado.confiavel() returns boolean language sql stable set search_path = '' as $$
  select privado.is_admin() or coalesce(auth.role(), '') = 'service_role' or current_user in ('postgres','supabase_admin') $$;
-- Quem tem até 16 anos (ou não informou a idade) não publica nada visível a outras pessoas.
create function privado.pode_interagir() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis p where p.id = (select auth.uid()) and not p.bloqueado
    and p.data_nascimento <= (current_date - interval '17 years')) $$;

create function privado.novo_usuario() returns trigger language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); nasc date;
begin
  begin nasc := nullif(m ->> 'data_nascimento', '')::date; exception when others then nasc := null; end;
  if nasc is not null and (nasc <= '1900-01-01' or nasc > current_date) then nasc := null; end if;
  insert into public.perfis (id, email, nome, telefone, estado, instrumento, data_nascimento, responsavel_nome, aceita_novidades, aceite_termos_em, papel)
  values (new.id, lower(coalesce(new.email, '')),
    left(coalesce(m ->> 'nome', m ->> 'full_name', m ->> 'name', ''), 120),
    left(nullif(m ->> 'telefone', ''), 30),
    case when m ->> 'estado' ~ '^[A-Z]{2}$' then m ->> 'estado' end,
    left(nullif(m ->> 'instrumento', ''), 60), nasc, left(nullif(m ->> 'responsavel_nome', ''), 120),
    coalesce(m ->> 'aceita_novidades', '') = 'true',
    case when m ->> 'aceite_termos' = 'true' then now() end,
    case when exists (select 1 from privado.admins_iniciais a where a.email = lower(new.email)) then 'admin'::public.papel_usuario else 'aluno' end);
  return new;
end $$;
create trigger ao_criar_usuario after insert on auth.users for each row execute function privado.novo_usuario();

create function privado.tg_perfis_protege() returns trigger language plpgsql set search_path = '' as $$
begin
  if privado.confiavel() then return new; end if;
  if new.papel is distinct from old.papel or new.bloqueado is distinct from old.bloqueado or new.email is distinct from old.email or new.id <> old.id then
    raise exception 'Somente o administrador altera papel, bloqueio ou e-mail';
  end if;
  if old.data_nascimento is not null and new.data_nascimento is distinct from old.data_nascimento then
    raise exception 'A data de nascimento só pode ser corrigida pelo administrador';
  end if;
  return new;
end $$;
create trigger perfis_protege before update on public.perfis for each row execute function privado.tg_perfis_protege();

-- ---------- catálogo ----------
create table public.instrumentos (
  id bigint generated always as identity primary key,
  nome text not null unique check (length(nome) between 2 and 60),
  ativo boolean not null default true,
  ordem int not null default 0
);
create table public.trilhas (
  id bigint generated always as identity primary key,
  slug text not null unique,
  nome text not null,
  descricao text,
  preco_anual_centavos int check (preco_anual_centavos > 0),
  ativa boolean not null default true,
  ordem int not null default 0
);
create table public.cursos (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titulo text not null check (length(titulo) between 3 and 140),
  resumo text check (length(resumo) <= 300),
  descricao text check (length(descricao) <= 8000),
  instrumento_id bigint references public.instrumentos (id),
  trilha_id bigint references public.trilhas (id),
  nivel text check (length(nivel) <= 80),
  formato public.formato_curso not null default 'gravado',
  professor_id uuid references public.perfis (id) on delete set null,
  professor_nome text not null default 'Alexandre Valladão',
  inicio date, fim date,
  libera_em timestamptz,
  vagas int check (vagas > 0),
  gratuito boolean not null default false,
  preco_mensal_centavos int check (preco_mensal_centavos > 0),
  banner_url text check (banner_url ~ '^(https://|/)'),
  status public.status_curso not null default 'rascunho',
  motivo_recusa text,
  ordem int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (fim is null or inicio is null or fim >= inicio)
);
create index cursos_status_idx on public.cursos (status, ordem);
create index cursos_professor_idx on public.cursos (professor_id);
create index cursos_trilha_idx on public.cursos (trilha_id);
create index cursos_instrumento_idx on public.cursos (instrumento_id);
create trigger cursos_upd before update on public.cursos for each row execute function privado.tg_updated_at();

-- Publicar é sempre decisão do administrador.
create function privado.tg_cursos_status() returns trigger language plpgsql set search_path = '' as $$
begin
  if privado.confiavel() then return new; end if;
  if tg_op = 'INSERT' then
    new.professor_id := auth.uid();
    if new.status not in ('rascunho','em_aprovacao') then raise exception 'A publicação depende do administrador'; end if;
  else
    if new.professor_id is distinct from old.professor_id then raise exception 'Somente o administrador troca o professor'; end if;
    if new.status is distinct from old.status and new.status not in ('rascunho','em_aprovacao') then
      raise exception 'A publicação depende do administrador'; end if;
  end if;
  return new;
end $$;
create trigger cursos_status before insert or update on public.cursos for each row execute function privado.tg_cursos_status();

create table public.aulas (
  id bigint generated always as identity primary key,
  curso_id bigint not null references public.cursos (id) on delete cascade,
  ordem int not null check (ordem between 1 and 99),
  titulo text not null check (length(titulo) between 2 and 160),
  descricao text check (length(descricao) <= 4000),
  data_hora timestamptz,
  duracao_min int check (duracao_min between 1 and 600),
  amostra boolean not null default false,
  publicada boolean not null default true,
  unique (curso_id, ordem) deferrable initially immediate
);
-- Vídeo e link do Zoom ficam em tabela própria: só quem tem acesso ao curso lê.
create table public.aulas_conteudo (
  aula_id bigint primary key references public.aulas (id) on delete cascade,
  video_provedor text check (video_provedor in ('bunny','youtube')),
  video_id text check (video_id ~ '^[A-Za-z0-9_-]{6,64}$'),
  zoom_url text check (zoom_url ~ '^https://([a-z0-9-]+\.)*zoom\.us/'),
  updated_at timestamptz not null default now()
);
create table public.materiais (
  id bigint generated always as identity primary key,
  aula_id bigint not null references public.aulas (id) on delete cascade,
  tipo text not null check (tipo in ('arquivo','link')),
  titulo text not null check (length(titulo) between 2 and 160),
  url text check (url ~ '^https://'),
  caminho text,
  ordem int not null default 0,
  created_at timestamptz not null default now(),
  check ((tipo = 'link' and url is not null) or (tipo = 'arquivo' and caminho is not null))
);
create index materiais_aula_idx on public.materiais (aula_id);

create table public.banners (
  id bigint generated always as identity primary key,
  titulo text not null check (length(titulo) between 2 and 120),
  subtitulo text check (length(subtitulo) <= 240),
  imagem_url text not null check (imagem_url ~ '^(https://|/)'),
  imagem_mobile_url text check (imagem_mobile_url ~ '^(https://|/)'),
  link text check (link ~ '^(https://|/)'),
  texto_botao text check (length(texto_botao) <= 40),
  inicio timestamptz, fim timestamptz,
  ativo boolean not null default true,
  ordem int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- assinaturas ----------
create table public.assinaturas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.perfis (id) on delete cascade,
  curso_id bigint references public.cursos (id),
  trilha_id bigint references public.trilhas (id),
  periodicidade public.periodicidade not null,
  valor_centavos int not null check (valor_centavos > 0),
  status public.status_assinatura not null default 'pendente',
  valido_ate timestamptz,
  mp_preapproval_id text unique,
  cancelada_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((curso_id is not null) <> (trilha_id is not null))
);
create index assinaturas_user_idx on public.assinaturas (user_id, status);
create index assinaturas_curso_idx on public.assinaturas (curso_id);
create index assinaturas_trilha_idx on public.assinaturas (trilha_id);
create trigger assinaturas_upd before update on public.assinaturas for each row execute function privado.tg_updated_at();

create table public.pagamentos (
  id text primary key,
  assinatura_id uuid not null references public.assinaturas (id) on delete cascade,
  valor_centavos int not null,
  status text not null,
  pago_em timestamptz,
  created_at timestamptz not null default now()
);
create index pagamentos_assinatura_idx on public.pagamentos (assinatura_id);

-- ---------- regras de acesso ----------
create function privado.gere_curso(c bigint) returns boolean language sql stable security definer set search_path = '' as $$
  select privado.is_admin() or (privado.is_professor() and exists (select 1 from public.cursos x where x.id = c and x.professor_id = (select auth.uid()))) $$;

create function privado.usuario_tem_curso(u uuid, c bigint) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.cursos x
    join public.perfis p on p.id = u and not p.bloqueado
    where x.id = c and x.status in ('publicado','encerrado') and (x.libera_em is null or x.libera_em <= now())
      and (x.gratuito or exists (
        select 1 from public.assinaturas a
        where a.user_id = u and a.valido_ate > now() and a.status in ('ativa','cancelada')
          and (a.curso_id = x.id or (a.trilha_id is not null and a.trilha_id = x.trilha_id))))) $$;

create function privado.tem_acesso_curso(c bigint) returns boolean language sql stable security definer set search_path = '' as $$
  select privado.gere_curso(c) or privado.usuario_tem_curso((select auth.uid()), c) $$;

create function privado.tem_acesso_aula(a bigint) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.aulas l join public.cursos x on x.id = l.curso_id where l.id = a and (
    privado.gere_curso(x.id) or (l.publicada and (privado.tem_acesso_curso(x.id)
      or (l.amostra and x.status = 'publicado' and (select auth.uid()) is not null and (x.libera_em is null or x.libera_em <= now())))))) $$;

create function privado.curso_visivel(c bigint) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cursos x where x.id = c and x.status = 'publicado') or privado.tem_acesso_curso(c) $$;

create function privado.gere_aula(a bigint) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.aulas l where l.id = a and privado.gere_curso(l.curso_id)) $$;

-- ---------- progresso e interação ----------
create table public.progresso (
  user_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  aula_id bigint not null references public.aulas (id) on delete cascade,
  concluida boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, aula_id)
);
create index progresso_aula_idx on public.progresso (aula_id);
create trigger progresso_upd before update on public.progresso for each row execute function privado.tg_updated_at();

create table public.perguntas (
  id bigint generated always as identity primary key,
  aula_id bigint not null references public.aulas (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  texto text not null check (length(texto) between 3 and 2000),
  resposta text check (length(resposta) <= 4000),
  respondida_em timestamptz,
  visivel_turma boolean not null default false,
  created_at timestamptz not null default now()
);
create index perguntas_aula_idx on public.perguntas (aula_id);
create index perguntas_user_idx on public.perguntas (user_id);

create table public.comentarios (
  id bigint generated always as identity primary key,
  aula_id bigint not null references public.aulas (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  autor_nome text not null default '',
  texto text not null check (length(texto) between 2 and 1500),
  denunciado boolean not null default false,
  oculto boolean not null default false,
  created_at timestamptz not null default now()
);
create index comentarios_aula_idx on public.comentarios (aula_id, created_at);
create index comentarios_user_idx on public.comentarios (user_id);

create table public.avaliacoes (
  curso_id bigint not null references public.cursos (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  nota int not null check (nota between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (curso_id, user_id)
);
create index avaliacoes_user_idx on public.avaliacoes (user_id);

create function privado.tg_comentario_autor() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select coalesce(nullif(split_part(trim(p.nome), ' ', 1), ''), 'Aluno') into new.autor_nome from public.perfis p where p.id = new.user_id;
  return new;
end $$;
create trigger comentario_autor before insert on public.comentarios for each row execute function privado.tg_comentario_autor();

-- ---------- RLS ----------
alter table privado.admins_iniciais enable row level security;
do $$ declare t text; begin
  foreach t in array array['perfis','instrumentos','trilhas','cursos','aulas','aulas_conteudo','materiais','banners','assinaturas','pagamentos','progresso','perguntas','comentarios','avaliacoes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
grant select on public.instrumentos, public.trilhas, public.cursos, public.aulas, public.banners to anon;

grant update on public.perfis to authenticated;
create policy perfis_le on public.perfis for select to authenticated using (id = (select auth.uid()) or privado.is_admin());
create policy perfis_edita on public.perfis for update to authenticated using (id = (select auth.uid()) or privado.is_admin()) with check (id = (select auth.uid()) or privado.is_admin());

grant insert, update, delete on public.instrumentos, public.trilhas, public.banners to authenticated;
create policy instrumentos_le on public.instrumentos for select using (true);
create policy instrumentos_adm_i on public.instrumentos for insert to authenticated with check (privado.is_admin());
create policy instrumentos_adm_u on public.instrumentos for update to authenticated using (privado.is_admin()) with check (privado.is_admin());
create policy instrumentos_adm_d on public.instrumentos for delete to authenticated using (privado.is_admin());
create policy trilhas_le on public.trilhas for select using (true);
create policy trilhas_adm_i on public.trilhas for insert to authenticated with check (privado.is_admin());
create policy trilhas_adm_u on public.trilhas for update to authenticated using (privado.is_admin()) with check (privado.is_admin());
create policy trilhas_adm_d on public.trilhas for delete to authenticated using (privado.is_admin());
create policy banners_le on public.banners for select using ((ativo and (inicio is null or inicio <= now()) and (fim is null or fim > now())) or privado.is_admin());
create policy banners_adm_i on public.banners for insert to authenticated with check (privado.is_admin());
create policy banners_adm_u on public.banners for update to authenticated using (privado.is_admin()) with check (privado.is_admin());
create policy banners_adm_d on public.banners for delete to authenticated using (privado.is_admin());

grant insert, update, delete on public.cursos, public.aulas, public.aulas_conteudo, public.materiais to authenticated;
create policy cursos_le on public.cursos for select using (status = 'publicado' or privado.tem_acesso_curso(id));
create policy cursos_i on public.cursos for insert to authenticated with check (privado.is_admin() or (privado.is_professor() and professor_id = (select auth.uid())));
create policy cursos_u on public.cursos for update to authenticated using (privado.gere_curso(id)) with check (privado.is_admin() or professor_id = (select auth.uid()));
create policy cursos_d on public.cursos for delete to authenticated using (privado.is_admin() or (privado.gere_curso(id) and status = 'rascunho'));
create policy aulas_le on public.aulas for select using ((publicada and privado.curso_visivel(curso_id)) or privado.gere_curso(curso_id));
create policy aulas_i on public.aulas for insert to authenticated with check (privado.gere_curso(curso_id));
create policy aulas_u on public.aulas for update to authenticated using (privado.gere_curso(curso_id)) with check (privado.gere_curso(curso_id));
create policy aulas_d on public.aulas for delete to authenticated using (privado.gere_curso(curso_id));
create policy conteudo_le on public.aulas_conteudo for select to authenticated using (privado.tem_acesso_aula(aula_id));
create policy conteudo_i on public.aulas_conteudo for insert to authenticated with check (privado.gere_aula(aula_id));
create policy conteudo_u on public.aulas_conteudo for update to authenticated using (privado.gere_aula(aula_id)) with check (privado.gere_aula(aula_id));
create policy conteudo_d on public.aulas_conteudo for delete to authenticated using (privado.gere_aula(aula_id));
create policy materiais_le on public.materiais for select to authenticated using (privado.tem_acesso_aula(aula_id));
create policy materiais_i on public.materiais for insert to authenticated with check (privado.gere_aula(aula_id));
create policy materiais_u on public.materiais for update to authenticated using (privado.gere_aula(aula_id)) with check (privado.gere_aula(aula_id));
create policy materiais_d on public.materiais for delete to authenticated using (privado.gere_aula(aula_id));

-- Assinaturas e pagamentos: só leitura; quem grava é o servidor de pagamentos.
create policy assinaturas_le on public.assinaturas for select to authenticated using (user_id = (select auth.uid()) or privado.is_admin());
create policy pagamentos_le on public.pagamentos for select to authenticated using (privado.is_admin() or exists (select 1 from public.assinaturas a where a.id = assinatura_id and a.user_id = (select auth.uid())));

grant insert, update on public.progresso to authenticated;
create policy progresso_le on public.progresso for select to authenticated using (user_id = (select auth.uid()));
create policy progresso_i on public.progresso for insert to authenticated with check (user_id = (select auth.uid()) and privado.tem_acesso_aula(aula_id));
create policy progresso_u on public.progresso for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and privado.tem_acesso_aula(aula_id));

grant insert (aula_id, texto) on public.perguntas to authenticated;
grant update (resposta, respondida_em, visivel_turma) on public.perguntas to authenticated;
create policy perguntas_le on public.perguntas for select to authenticated using (user_id = (select auth.uid()) or privado.gere_aula(aula_id) or (visivel_turma and privado.tem_acesso_aula(aula_id)));
create policy perguntas_i on public.perguntas for insert to authenticated with check (user_id = (select auth.uid()) and privado.tem_acesso_aula(aula_id));
create policy perguntas_u on public.perguntas for update to authenticated using (privado.gere_aula(aula_id)) with check (privado.gere_aula(aula_id));

grant insert (aula_id, texto) on public.comentarios to authenticated;
grant update (denunciado, oculto) on public.comentarios to authenticated;
grant delete on public.comentarios to authenticated;
create policy comentarios_le on public.comentarios for select to authenticated using ((not oculto and privado.tem_acesso_aula(aula_id)) or user_id = (select auth.uid()) or privado.is_admin());
create policy comentarios_i on public.comentarios for insert to authenticated with check (user_id = (select auth.uid()) and privado.pode_interagir() and privado.tem_acesso_aula(aula_id));
create policy comentarios_u on public.comentarios for update to authenticated using (privado.is_admin()) with check (privado.is_admin());
create policy comentarios_d on public.comentarios for delete to authenticated using (user_id = (select auth.uid()) or privado.is_admin());

grant insert, update on public.avaliacoes to authenticated;
create policy avaliacoes_le on public.avaliacoes for select to authenticated using (user_id = (select auth.uid()) or privado.gere_curso(curso_id));
create policy avaliacoes_i on public.avaliacoes for insert to authenticated with check (user_id = (select auth.uid()) and privado.tem_acesso_curso(curso_id));
create policy avaliacoes_u on public.avaliacoes for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and privado.tem_acesso_curso(curso_id));

-- ---------- funções públicas ----------
create function public.denunciar_comentario(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.comentarios c set denunciado = true where c.id = p_id and privado.tem_acesso_aula(c.aula_id);
end $$;
create function public.meu_acesso(p_curso bigint) returns boolean language sql stable security definer set search_path = '' as $$ select privado.tem_acesso_curso(p_curso) $$;
create function public.posso_interagir() returns boolean language sql stable security definer set search_path = '' as $$ select privado.pode_interagir() $$;
create function public.nota_curso(p_curso bigint) returns table (media numeric, total bigint) language sql stable security definer set search_path = '' as $$
  select round(avg(nota), 1), count(*) from public.avaliacoes where curso_id = p_curso and privado.curso_visivel(p_curso) $$;

-- Painel da turma: quem tem acesso ao curso e como está andando.
create function public.painel_turma(p_curso bigint) returns table (nome text, concluidas bigint, total bigint, ultimo_acesso timestamptz, nota int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not privado.gere_curso(p_curso) then raise exception 'Sem permissão'; end if;
  return query
  with aulas_c as (select l.id from public.aulas l where l.curso_id = p_curso and l.publicada),
  alunos as (
    select distinct a.user_id from public.assinaturas a join public.cursos x on x.id = p_curso
      where a.valido_ate > now() and a.status in ('ativa','cancelada') and (a.curso_id = x.id or a.trilha_id = x.trilha_id)
    union select distinct g.user_id from public.progresso g where g.aula_id in (select id from aulas_c))
  select p.nome, count(g.aula_id) filter (where g.concluida), (select count(*) from aulas_c), max(g.updated_at), max(v.nota)
  from alunos s join public.perfis p on p.id = s.user_id
  left join public.progresso g on g.user_id = s.user_id and g.aula_id in (select id from aulas_c)
  left join public.avaliacoes v on v.user_id = s.user_id and v.curso_id = p_curso
  where p.papel = 'aluno' group by p.id, p.nome order by p.nome;
end $$;
revoke execute on function public.denunciar_comentario(bigint), public.meu_acesso(bigint), public.posso_interagir(), public.painel_turma(bigint) from public, anon;
grant execute on function public.denunciar_comentario(bigint), public.meu_acesso(bigint), public.posso_interagir(), public.painel_turma(bigint) to authenticated;

-- ---------- arquivos ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('imagens', 'imagens', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('materiais', 'materiais', false, 52428800, array['application/pdf','audio/mpeg','audio/mp4','audio/wav','audio/x-wav','image/png','image/jpeg','application/zip','application/x-zip-compressed']);
create policy imagens_envia on storage.objects for insert to authenticated with check (bucket_id = 'imagens' and privado.is_professor() and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy imagens_apaga on storage.objects for delete to authenticated using (bucket_id = 'imagens' and (privado.is_admin() or (privado.is_professor() and (storage.foldername(name))[1] = (select auth.uid())::text)));
-- caminho: <aula_id>/<arquivo>
create function privado.aula_do_caminho(n text) returns bigint language sql immutable set search_path = '' as $$
  select case when split_part(n, '/', 1) ~ '^[0-9]{1,15}$' then split_part(n, '/', 1)::bigint end $$;
create policy materiais_baixa on storage.objects for select to authenticated using (bucket_id = 'materiais' and privado.tem_acesso_aula(privado.aula_do_caminho(name)));
create policy materiais_envia on storage.objects for insert to authenticated with check (bucket_id = 'materiais' and privado.gere_aula(privado.aula_do_caminho(name)));
create policy materiais_apaga on storage.objects for delete to authenticated using (bucket_id = 'materiais' and privado.gere_aula(privado.aula_do_caminho(name)));
