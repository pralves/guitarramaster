-- Entrevistas, videoblog, loja, workshops, aulas particulares, comunidade, bandas e currículo musical.
create type public.moderacao as enum ('pendente', 'aprovado', 'recusado');

-- ---------- conteúdo do administrador ----------
create table public.conteudos (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('entrevista', 'blog')),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titulo text not null check (length(titulo) between 3 and 160),
  resumo text check (length(resumo) <= 300),
  corpo text check (length(corpo) <= 30000),
  tema text check (tema in ('teoria', 'musica', 'guitarra')),
  convidado_nome text check (length(convidado_nome) <= 120),
  convidado_bio text check (length(convidado_bio) <= 1000),
  convidado_link text check (convidado_link ~ '^https://'),
  imagem_url text check (imagem_url ~ '^(https://|/)'),
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  publicado boolean not null default false,
  publicado_em timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (tipo <> 'entrevista' or convidado_nome is not null),
  check (tipo <> 'blog' or tema is not null)
);
create index conteudos_lista_idx on public.conteudos (tipo, publicado, publicado_em desc);
create trigger conteudos_upd before update on public.conteudos for each row execute function privado.tg_updated_at();

create table public.produtos (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('proprio', 'afiliado')),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titulo text not null check (length(titulo) between 3 and 160),
  resumo text check (length(resumo) <= 300),
  descricao text check (length(descricao) <= 8000),
  categoria text not null default 'Outros' check (length(categoria) between 2 and 60),
  imagem_url text check (imagem_url ~ '^(https://|/)'),
  link_afiliado text check (link_afiliado ~ '^https://(([a-z0-9-]+\.)*mercadoli(vre|bre)\.com(\.br)?|meli\.la)/'),
  preco_centavos int check (preco_centavos > 0),
  frete_centavos int check (frete_centavos >= 0),
  prazo_dias int check (prazo_dias between 1 and 60),
  estoque int not null default 0 check (estoque >= 0),
  isbn text check (length(isbn) <= 20),
  ativo boolean not null default false,
  ordem int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint produtos_completo check (not ativo or (tipo = 'afiliado' and link_afiliado is not null) or (tipo = 'proprio' and preco_centavos is not null and frete_centavos is not null))
);
create index produtos_lista_idx on public.produtos (ativo, ordem);
create trigger produtos_upd before update on public.produtos for each row execute function privado.tg_updated_at();

create table public.workshops (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titulo text not null check (length(titulo) between 3 and 160),
  resumo text check (length(resumo) <= 300),
  descricao text check (length(descricao) <= 8000),
  imagem_url text check (imagem_url ~ '^(https://|/)'),
  inicio timestamptz not null,
  fim timestamptz check (fim > inicio),
  local_nome text not null check (length(local_nome) between 2 and 160),
  endereco text check (length(endereco) <= 300),
  cidade text not null default 'Rio de Janeiro' check (length(cidade) <= 80),
  vagas int not null check (vagas > 0),
  preco_centavos int not null default 0 check (preco_centavos >= 0),
  publicado boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index workshops_lista_idx on public.workshops (publicado, inicio);
create trigger workshops_upd before update on public.workshops for each row execute function privado.tg_updated_at();

-- ---------- aulas particulares ----------
create table public.config_particulares (
  id int primary key default 1 check (id = 1),
  aberta boolean not null default true,
  descricao text check (length(descricao) <= 2000),
  valor_centavos int check (valor_centavos > 0),
  duracao_min int not null default 60 check (duracao_min between 15 and 240)
);
insert into public.config_particulares (descricao) values ('Aula individual, on-line e ao vivo pelo Zoom, com o conteúdo montado para o seu momento na música.');

create table public.particulares (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  instrumento text check (length(instrumento) <= 60),
  objetivo text not null check (length(objetivo) between 5 and 1500),
  preferencias text not null check (length(preferencias) between 3 and 500),
  status text not null default 'solicitada' check (status in ('solicitada', 'confirmada', 'realizada', 'recusada', 'cancelada')),
  inicio timestamptz,
  duracao_min int check (duracao_min between 15 and 240),
  valor_centavos int check (valor_centavos >= 0),
  mensagem text check (length(mensagem) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint particulares_confirmada check (status <> 'confirmada' or (inicio is not null and valor_centavos is not null))
);
create index particulares_user_idx on public.particulares (user_id);
create index particulares_status_idx on public.particulares (status, inicio);
create trigger particulares_upd before update on public.particulares for each row execute function privado.tg_updated_at();
-- O link da sala fica à parte: o aluno só lê depois de pagar.
create table public.particulares_sala (
  particular_id bigint primary key references public.particulares (id) on delete cascade,
  zoom_url text not null check (zoom_url ~ '^https://([a-z0-9-]+\.)*zoom\.us/')
);

-- ---------- pedidos avulsos: produto, workshop e aula particular ----------
create table public.pedidos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.perfis (id) on delete cascade,
  tipo text not null check (tipo in ('produto', 'workshop', 'particular')),
  produto_id bigint references public.produtos (id),
  workshop_id bigint references public.workshops (id),
  particular_id bigint references public.particulares (id),
  titulo text not null,
  quantidade int not null default 1 check (quantidade between 1 and 10),
  valor_centavos int not null check (valor_centavos >= 0),
  frete_centavos int not null default 0 check (frete_centavos >= 0),
  endereco jsonb,
  status text not null default 'pendente' check (status in ('pendente', 'pago', 'enviado', 'entregue', 'cancelado', 'devolvido')),
  rastreio text check (length(rastreio) <= 120),
  mp_payment_id text unique,
  pago_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(produto_id, workshop_id, particular_id) = 1)
);
create index pedidos_user_idx on public.pedidos (user_id, created_at desc);
create index pedidos_status_idx on public.pedidos (status, created_at desc);
create index pedidos_produto_idx on public.pedidos (produto_id);
create index pedidos_workshop_idx on public.pedidos (workshop_id);
create index pedidos_particular_idx on public.pedidos (particular_id);
create trigger pedidos_upd before update on public.pedidos for each row execute function privado.tg_updated_at();

create function privado.particular_paga(p bigint) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pedidos o where o.particular_id = p and o.status = 'pago') $$;

create function public.vagas_workshop(p_id bigint) returns int language sql stable security definer set search_path = '' as $$
  select greatest(0, w.vagas - (select count(*) from public.pedidos o where o.workshop_id = w.id and (o.status = 'pago' or (o.status = 'pendente' and o.created_at > now() - interval '1 hour'))))::int
  from public.workshops w where w.id = p_id and w.publicado $$;

-- Preço, frete, estoque e vagas saem sempre do banco, nunca do navegador.
create function public.criar_pedido(p_tipo text, p_ref bigint, p_quantidade int default 1, p_endereco jsonb default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); pr public.produtos; w public.workshops; a public.particulares; livre int; novo uuid; e jsonb;
begin
  if u is null or not exists (select 1 from public.perfis where id = u and not bloqueado) then raise exception 'Entre na sua conta para continuar.'; end if;
  if p_tipo = 'produto' then
    select * into pr from public.produtos where id = p_ref and ativo and tipo = 'proprio' for update;
    if not found then raise exception 'Este produto não está à venda.'; end if;
    if p_quantidade is null or p_quantidade not between 1 and 10 then raise exception 'Escolha de 1 a 10 unidades.'; end if;
    update public.pedidos set status = 'cancelado' where user_id = u and produto_id = pr.id and status = 'pendente';
    livre := pr.estoque - coalesce((select sum(quantidade) from public.pedidos where produto_id = pr.id and status = 'pendente' and created_at > now() - interval '1 hour'), 0);
    if livre < p_quantidade then raise exception 'Não há estoque para essa quantidade.'; end if;
    select jsonb_object_agg(k, left(trim(p_endereco ->> k), 160)) into e from unnest(array['nome','telefone','cep','rua','numero','complemento','bairro','cidade','uf']) k where coalesce(trim(p_endereco ->> k), '') <> '';
    if e is null or not (e ?& array['nome','telefone','cep','rua','numero','bairro','cidade','uf']) or regexp_replace(e ->> 'cep', '\D', '', 'g') !~ '^\d{8}$' or e ->> 'uf' !~ '^[A-Z]{2}$' then
      raise exception 'Preencha o endereço completo, com CEP de 8 números.'; end if;
    insert into public.pedidos (user_id, tipo, produto_id, titulo, quantidade, valor_centavos, frete_centavos, endereco)
    values (u, 'produto', pr.id, pr.titulo, p_quantidade, pr.preco_centavos * p_quantidade, pr.frete_centavos, e) returning id into novo;
  elsif p_tipo = 'workshop' then
    select * into w from public.workshops where id = p_ref and publicado and inicio > now() for update;
    if not found then raise exception 'As inscrições deste workshop estão encerradas.'; end if;
    if exists (select 1 from public.pedidos where user_id = u and workshop_id = w.id and status = 'pago') then raise exception 'Você já está inscrito neste workshop.'; end if;
    update public.pedidos set status = 'cancelado' where user_id = u and workshop_id = w.id and status = 'pendente';
    if public.vagas_workshop(w.id) < 1 then raise exception 'As vagas acabaram.'; end if;
    insert into public.pedidos (user_id, tipo, workshop_id, titulo, valor_centavos, status, pago_em)
    values (u, 'workshop', w.id, w.titulo, w.preco_centavos, case when w.preco_centavos = 0 then 'pago' else 'pendente' end, case when w.preco_centavos = 0 then now() end) returning id into novo;
  elsif p_tipo = 'particular' then
    select * into a from public.particulares where id = p_ref and user_id = u and status = 'confirmada' for update;
    if not found then raise exception 'Esta aula ainda não foi confirmada pelo professor.'; end if;
    if privado.particular_paga(a.id) then raise exception 'Esta aula já está paga.'; end if;
    update public.pedidos set status = 'cancelado' where particular_id = a.id and status = 'pendente';
    insert into public.pedidos (user_id, tipo, particular_id, titulo, valor_centavos, status, pago_em)
    values (u, 'particular', a.id, 'Aula particular', a.valor_centavos, case when a.valor_centavos = 0 then 'pago' else 'pendente' end, case when a.valor_centavos = 0 then now() end) returning id into novo;
  else raise exception 'Pedido inválido.'; end if;
  return novo;
end $$;

-- Chamadas só pelo servidor de pagamentos.
create function public.confirmar_pedido(p_id uuid, p_pagamento text, p_valor_centavos int) returns boolean language plpgsql security definer set search_path = '' as $$
declare o public.pedidos;
begin
  select * into o from public.pedidos where id = p_id for update;
  if not found or o.status not in ('pendente', 'cancelado') then return false; end if;
  if p_valor_centavos < o.valor_centavos + o.frete_centavos then raise exception 'Valor pago menor que o do pedido'; end if;
  update public.pedidos set status = 'pago', mp_payment_id = p_pagamento, pago_em = now() where id = o.id;
  if o.produto_id is not null then update public.produtos set estoque = greatest(0, estoque - o.quantidade) where id = o.produto_id; end if;
  return true;
end $$;
create function public.devolver_pedido(p_id uuid, p_pagamento text) returns boolean language plpgsql security definer set search_path = '' as $$
declare o public.pedidos;
begin
  select * into o from public.pedidos where id = p_id and mp_payment_id = p_pagamento for update;
  if not found or o.status = 'devolvido' then return false; end if;
  update public.pedidos set status = 'devolvido' where id = o.id;
  if o.produto_id is not null and o.status = 'pago' then update public.produtos set estoque = estoque + o.quantidade where id = o.produto_id; end if;
  return true;
end $$;

-- Regra combinada: remarcar ou cancelar até 24 horas antes.
create function public.mudar_particular(p_id bigint, p_acao text, p_preferencias text default null) returns void language plpgsql security definer set search_path = '' as $$
declare a public.particulares;
begin
  select * into a from public.particulares where id = p_id and user_id = auth.uid() and status in ('solicitada', 'confirmada') for update;
  if not found then raise exception 'Aula não encontrada.'; end if;
  if a.status = 'confirmada' and a.inicio < now() + interval '24 hours' then raise exception 'Faltam menos de 24 horas para a aula. Fale com o professor.'; end if;
  if p_acao = 'cancelar' then
    if privado.particular_paga(a.id) then raise exception 'Esta aula já está paga. Peça o reembolso por e-mail ou remarque.'; end if;
    update public.particulares set status = 'cancelada' where id = a.id;
  elsif p_acao = 'remarcar' then
    if length(coalesce(trim(p_preferencias), '')) < 3 then raise exception 'Escreva os novos dias e horários.'; end if;
    update public.particulares set status = 'solicitada', inicio = null, preferencias = left(trim(p_preferencias), 500) where id = a.id;
  else raise exception 'Ação inválida.'; end if;
end $$;

-- ---------- comunidade ----------
create function privado.autor_ativo(u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis p where p.id = u and not p.bloqueado) $$;

-- Tudo o que o usuário inclui ou edita volta para a fila de aprovação.
create function privado.tg_moderacao() returns trigger language plpgsql set search_path = '' as $$
declare fora text[] := array['ativo','updated_at','status','motivo','denunciado','autor_nome','curtidas'];
begin
  if tg_op = 'INSERT' then
    if privado.is_admin() then new.status := 'aprovado';
    elsif not privado.confiavel() then new.status := 'pendente'; new.motivo := null; new.denunciado := false; end if;
    return new;
  end if;
  if privado.confiavel() then return new; end if;
  if new.user_id <> old.user_id then raise exception 'Não é possível trocar o autor'; end if;
  new.denunciado := old.denunciado;
  if (to_jsonb(new) - fora) = (to_jsonb(old) - fora) then new.status := old.status; new.motivo := old.motivo;
  else new.status := 'pendente'; new.motivo := null; end if;
  return new;
end $$;

create table public.curriculos (
  user_id uuid primary key default auth.uid() references public.perfis (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nome_artistico text not null check (length(nome_artistico) between 2 and 120),
  foto_path text check (length(foto_path) <= 200),
  titulo text check (length(titulo) <= 120),
  cidade text check (length(cidade) <= 80),
  estado text check (estado ~ '^[A-Z]{2}$'),
  bio text check (length(bio) <= 3000),
  instrumentos text[] not null default '{}' check (cardinality(instrumentos) <= 10),
  estilos text[] not null default '{}' check (cardinality(estilos) <= 15),
  nivel text check (nivel in ('Iniciante', 'Intermediário', 'Avançado', 'Profissional')),
  interesse text not null default 'ambos' check (interesse in ('profissional', 'amador', 'ambos')),
  disponibilidade text check (length(disponibilidade) <= 200),
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  link text check (link ~ '^https://' and length(link) <= 300),
  status public.moderacao not null default 'pendente',
  motivo text check (length(motivo) <= 500),
  denunciado boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index curriculos_status_idx on public.curriculos (status, updated_at desc);
create trigger curriculos_mod before insert or update on public.curriculos for each row execute function privado.tg_moderacao();
create trigger curriculos_upd before update on public.curriculos for each row execute function privado.tg_updated_at();

create table public.experiencias (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.curriculos (user_id) on delete cascade,
  tipo text not null check (tipo in ('banda', 'show', 'gravacao', 'ensino', 'formacao', 'premio', 'outro')),
  titulo text not null check (length(titulo) between 2 and 160),
  local text check (length(local) <= 160),
  ano_inicio int check (ano_inicio between 1930 and 2100),
  ano_fim int check (ano_fim between 1930 and 2100),
  descricao text check (length(descricao) <= 1000),
  check (ano_fim is null or ano_inicio is null or ano_fim >= ano_inicio)
);
create index experiencias_user_idx on public.experiencias (user_id);
create function privado.tg_experiencia_modera() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not privado.is_admin() then
    update public.curriculos set status = 'pendente', motivo = null where user_id = coalesce(new.user_id, old.user_id);
  end if;
  return null;
end $$;
create trigger experiencias_mod after insert or update or delete on public.experiencias for each row execute function privado.tg_experiencia_modera();

create table public.tabela_cache (
  id bigint generated always as identity primary key,
  servico text not null check (length(servico) between 3 and 160),
  minimo_centavos int not null check (minimo_centavos > 0),
  fonte text not null check (length(fonte) between 2 and 160),
  ativo boolean not null default true,
  ordem int not null default 0
);
insert into public.tabela_cache (servico, minimo_centavos, fonte, ordem) values
  ('Show acompanhando artista nacional', 210000, 'SindMusi-RJ, 2026', 1),
  ('Baile', 86000, 'SindMusi-RJ, 2026', 2),
  ('Música ambiente ao vivo, por apresentação', 86000, 'SindMusi-RJ, 2026', 3),
  ('Casamento e cerimônia religiosa', 56000, 'SindMusi-RJ, 2026', 4),
  ('Bar ou restaurante, 3 entradas de 1 hora', 42000, 'SindMusi-RJ, 2026', 5);

create table public.anuncios (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  autor_nome text not null default '',
  tipo text not null check (tipo in ('formar_banda', 'procuro_musico', 'procuro_banda', 'ofereco_show')),
  titulo text not null check (length(titulo) between 5 and 140),
  descricao text not null check (length(descricao) between 10 and 3000),
  instrumentos text[] not null default '{}' check (cardinality(instrumentos) <= 10),
  estilos text[] not null default '{}' check (cardinality(estilos) <= 15),
  cidade text not null check (length(cidade) between 2 and 80),
  estado text not null check (estado ~ '^[A-Z]{2}$'),
  interesse text not null check (interesse in ('profissional', 'amador')),
  cache_id bigint references public.tabela_cache (id),
  musicos int check (musicos between 1 and 50),
  valor_centavos int check (valor_centavos > 0),
  ativo boolean not null default true,
  status public.moderacao not null default 'pendente',
  motivo text check (length(motivo) <= 500),
  denunciado boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index anuncios_lista_idx on public.anuncios (status, ativo, created_at desc);
create index anuncios_user_idx on public.anuncios (user_id);
create index anuncios_cache_idx on public.anuncios (cache_id);
create function privado.tg_anuncio_cache() returns trigger language plpgsql security definer set search_path = '' as $$
declare t public.tabela_cache;
begin
  if new.interesse = 'amador' then new.cache_id := null; new.valor_centavos := null; return new; end if;
  if new.tipo in ('ofereco_show', 'procuro_musico') and (new.cache_id is null or new.valor_centavos is null) then
    raise exception 'Na oferta profissional, informe o tipo de serviço e o cachê por músico.'; end if;
  if new.valor_centavos is not null and (tg_op = 'INSERT' or new.valor_centavos is distinct from old.valor_centavos or new.cache_id is distinct from old.cache_id) then
    select * into t from public.tabela_cache where id = new.cache_id and ativo;
    if not found then raise exception 'Escolha o tipo de serviço da tabela de cachê.'; end if;
    if new.valor_centavos < t.minimo_centavos then
      raise exception 'O cachê mínimo para "%" é R$ % por músico (%).', t.servico, replace(to_char(t.minimo_centavos / 100.0, 'FM999990.00'), '.', ','), t.fonte; end if;
  end if;
  return new;
end $$;
create trigger anuncios_cache before insert or update on public.anuncios for each row execute function privado.tg_anuncio_cache();
create trigger anuncios_mod before insert or update on public.anuncios for each row execute function privado.tg_moderacao();
create trigger anuncios_upd before update on public.anuncios for each row execute function privado.tg_updated_at();

create table public.posts (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  autor_nome text not null default '',
  tipo text not null check (tipo in ('video', 'audio', 'texto')),
  titulo text not null check (length(titulo) between 3 and 140),
  texto text check (length(texto) <= 5000),
  instrumento text check (length(instrumento) <= 60),
  estilo text check (length(estilo) <= 60),
  youtube_id text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  midia_path text check (length(midia_path) <= 200),
  direitos boolean not null check (direitos),
  curtidas int not null default 0,
  status public.moderacao not null default 'pendente',
  motivo text check (length(motivo) <= 500),
  denunciado boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_conteudo check ((tipo = 'video' and num_nonnulls(youtube_id, midia_path) = 1) or (tipo = 'audio' and midia_path is not null) or (tipo = 'texto' and length(coalesce(texto, '')) >= 10))
);
create index posts_lista_idx on public.posts (status, created_at desc);
create index posts_user_idx on public.posts (user_id);
create index posts_midia_idx on public.posts (midia_path);
create trigger posts_mod before insert or update on public.posts for each row execute function privado.tg_moderacao();
create trigger posts_upd before update on public.posts for each row execute function privado.tg_updated_at();
create function privado.tg_autor() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select coalesce((select c.nome_artistico from public.curriculos c where c.user_id = new.user_id and c.status = 'aprovado'), nullif(split_part(trim(p.nome), ' ', 1), ''), 'Associado')
    into new.autor_nome from public.perfis p where p.id = new.user_id;
  return new;
end $$;
create trigger posts_autor before insert on public.posts for each row execute function privado.tg_autor();
create trigger anuncios_autor before insert on public.anuncios for each row execute function privado.tg_autor();

-- Só aceita arquivo da pasta do próprio autor.
create function privado.tg_midia_propria() returns trigger language plpgsql set search_path = '' as $$
declare c text := case when tg_table_name = 'posts' then to_jsonb(new) ->> 'midia_path' else to_jsonb(new) ->> 'foto_path' end;
begin
  if c is not null and split_part(c, '/', 1) <> new.user_id::text then raise exception 'Arquivo inválido'; end if;
  return new;
end $$;
create trigger posts_midia before insert or update on public.posts for each row execute function privado.tg_midia_propria();
create trigger curriculos_midia before insert or update on public.curriculos for each row execute function privado.tg_midia_propria();

create table public.curtidas (
  post_id bigint not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  primary key (post_id, user_id)
);
create index curtidas_user_idx on public.curtidas (user_id);
create function privado.tg_curtidas() returns trigger language plpgsql security definer set search_path = '' as $$
declare p bigint := coalesce(new.post_id, old.post_id);
begin update public.posts set curtidas = (select count(*) from public.curtidas where post_id = p) where id = p; return null; end $$;
create trigger curtidas_conta after insert or delete on public.curtidas for each row execute function privado.tg_curtidas();

create function privado.post_visivel(p bigint) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.posts x where x.id = p and x.status = 'aprovado' and privado.autor_ativo(x.user_id)) $$;
create table public.post_comentarios (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  autor_nome text not null default '',
  texto text not null check (length(texto) between 2 and 1000),
  denunciado boolean not null default false,
  oculto boolean not null default false,
  created_at timestamptz not null default now()
);
create index post_comentarios_idx on public.post_comentarios (post_id, created_at);
create index post_comentarios_user_idx on public.post_comentarios (user_id);
create trigger post_comentarios_autor before insert on public.post_comentarios for each row execute function privado.tg_autor();

-- ---------- mensagens entre músicos ----------
create table public.bloqueios (
  user_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  bloqueado_id uuid not null references public.perfis (id) on delete cascade,
  primary key (user_id, bloqueado_id)
);
create index bloqueios_alvo_idx on public.bloqueios (bloqueado_id);
create table public.mensagens (
  id bigint generated always as identity primary key,
  de_id uuid not null references public.perfis (id) on delete cascade,
  para_id uuid not null references public.perfis (id) on delete cascade,
  anuncio_id bigint references public.anuncios (id) on delete set null,
  texto text not null check (length(texto) between 2 and 2000),
  lida boolean not null default false,
  denunciado boolean not null default false,
  created_at timestamptz not null default now(),
  check (de_id <> para_id)
);
create index mensagens_para_idx on public.mensagens (para_id, created_at desc);
create index mensagens_de_idx on public.mensagens (de_id, created_at desc);
create index mensagens_anuncio_idx on public.mensagens (anuncio_id);

create function public.enviar_mensagem(p_para uuid, p_texto text, p_anuncio bigint default null) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid();
begin
  if not privado.pode_interagir() then raise exception 'As mensagens ficam disponíveis a partir dos 17 anos, com a data de nascimento informada.'; end if;
  if u = p_para then raise exception 'Este anúncio é seu.'; end if;
  if length(coalesce(trim(p_texto), '')) < 2 then raise exception 'Escreva sua mensagem.'; end if;
  -- Só recebe mensagem quem se expôs na área de bandas ou já escreveu para esta pessoa.
  if not privado.autor_ativo(p_para) or not (
    exists (select 1 from public.curriculos c where c.user_id = p_para and c.status = 'aprovado')
    or exists (select 1 from public.anuncios a where a.user_id = p_para and a.status = 'aprovado' and a.ativo)
    or exists (select 1 from public.mensagens m where m.de_id = p_para and m.para_id = u)) then raise exception 'Esta pessoa não está recebendo mensagens.'; end if;
  if exists (select 1 from public.bloqueios b where (b.user_id = p_para and b.bloqueado_id = u) or (b.user_id = u and b.bloqueado_id = p_para)) then raise exception 'Esta pessoa não está recebendo mensagens.'; end if;
  if (select count(*) from public.mensagens where de_id = u and created_at > now() - interval '1 hour') >= 30 then raise exception 'Muitas mensagens em pouco tempo. Tente mais tarde.'; end if;
  insert into public.mensagens (de_id, para_id, anuncio_id, texto)
  values (u, p_para, (select a.id from public.anuncios a where a.id = p_anuncio and a.user_id = p_para), left(trim(p_texto), 2000));
end $$;
create function public.minhas_conversas() returns table (pessoa uuid, nome text, ultima text, quando timestamptz, novas bigint) language sql stable security definer set search_path = '' as $$
  with m as (select case when de_id = auth.uid() then para_id else de_id end as outra, x.* from public.mensagens x where de_id = auth.uid() or para_id = auth.uid())
  select m.outra, coalesce((select c.nome_artistico from public.curriculos c where c.user_id = m.outra and c.status = 'aprovado'), nullif(split_part(trim((select p.nome from public.perfis p where p.id = m.outra)), ' ', 1), ''), 'Associado'),
    left((array_agg(m.texto order by m.created_at desc))[1], 120), max(m.created_at), count(*) filter (where m.para_id = auth.uid() and not m.lida)
  from m group by m.outra order by max(m.created_at) desc $$;
create function public.ler_conversa(p_pessoa uuid) returns void language sql security definer set search_path = '' as $$
  update public.mensagens set lida = true where para_id = auth.uid() and de_id = p_pessoa and not lida $$;

create function public.denunciar(p_tipo text, p_id text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta para denunciar.'; end if;
  if p_tipo = 'post' then update public.posts set denunciado = true where id = p_id::bigint and status = 'aprovado';
  elsif p_tipo = 'comentario' then update public.post_comentarios set denunciado = true where id = p_id::bigint and privado.post_visivel(post_id);
  elsif p_tipo = 'anuncio' then update public.anuncios set denunciado = true where id = p_id::bigint and status = 'aprovado';
  elsif p_tipo = 'curriculo' then update public.curriculos set denunciado = true where user_id = p_id::uuid and status = 'aprovado';
  elsif p_tipo = 'mensagem' then update public.mensagens set denunciado = true where id = p_id::bigint and para_id = auth.uid();
  else raise exception 'Denúncia inválida.'; end if;
end $$;

-- ---------- RLS ----------
do $$ declare t text; begin
  foreach t in array array['conteudos','produtos','workshops','config_particulares','particulares','particulares_sala','pedidos','curriculos','experiencias','tabela_cache','anuncios','posts','curtidas','post_comentarios','bloqueios','mensagens'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
  foreach t in array array['conteudos','produtos','workshops','tabela_cache','config_particulares'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (privado.is_admin())', t || '_adm_i', t);
    execute format('create policy %I on public.%I for update to authenticated using (privado.is_admin()) with check (privado.is_admin())', t || '_adm_u', t);
    execute format('create policy %I on public.%I for delete to authenticated using (privado.is_admin())', t || '_adm_d', t);
  end loop;
end $$;
grant select on public.conteudos, public.produtos, public.workshops, public.config_particulares, public.curriculos, public.experiencias, public.tabela_cache, public.anuncios, public.posts, public.post_comentarios to anon;
create policy conteudos_le on public.conteudos for select using ((publicado and publicado_em <= now()) or privado.is_admin());
create policy produtos_le on public.produtos for select using (ativo or privado.is_admin());
create policy workshops_le on public.workshops for select using (publicado or privado.is_admin());
create policy tabela_cache_le on public.tabela_cache for select using (true);
create policy config_particulares_le on public.config_particulares for select using (true);

grant insert (instrumento, objetivo, preferencias) on public.particulares to authenticated;
grant update (status, inicio, duracao_min, valor_centavos, mensagem) on public.particulares to authenticated;
create policy particulares_le on public.particulares for select to authenticated using (user_id = (select auth.uid()) or privado.is_professor());
create policy particulares_i on public.particulares for insert to authenticated with check (user_id = (select auth.uid()) and privado.autor_ativo(user_id) and exists (select 1 from public.config_particulares c where c.aberta));
create policy particulares_u on public.particulares for update to authenticated using (privado.is_professor()) with check (privado.is_professor());
grant insert, update, delete on public.particulares_sala to authenticated;
create policy sala_le on public.particulares_sala for select to authenticated using (privado.is_professor() or (privado.particular_paga(particular_id) and exists (select 1 from public.particulares a where a.id = particular_id and a.user_id = (select auth.uid()))));
create policy sala_i on public.particulares_sala for insert to authenticated with check (privado.is_professor());
create policy sala_u on public.particulares_sala for update to authenticated using (privado.is_professor()) with check (privado.is_professor());
create policy sala_d on public.particulares_sala for delete to authenticated using (privado.is_professor());

grant update (status, rastreio) on public.pedidos to authenticated;
create policy pedidos_le on public.pedidos for select to authenticated using (user_id = (select auth.uid()) or privado.is_admin());
create policy pedidos_u on public.pedidos for update to authenticated using (privado.is_admin()) with check (privado.is_admin());

grant insert (slug, nome_artistico, foto_path, titulo, cidade, estado, bio, instrumentos, estilos, nivel, interesse, disponibilidade, youtube_id, link), delete on public.curriculos to authenticated;
grant update (nome_artistico, foto_path, titulo, cidade, estado, bio, instrumentos, estilos, nivel, interesse, disponibilidade, youtube_id, link, status, motivo, denunciado) on public.curriculos to authenticated;
create policy curriculos_le on public.curriculos for select using ((status = 'aprovado' and privado.autor_ativo(user_id)) or user_id = (select auth.uid()) or privado.is_admin());
create policy curriculos_i on public.curriculos for insert to authenticated with check (user_id = (select auth.uid()) and privado.pode_interagir());
create policy curriculos_u on public.curriculos for update to authenticated using ((user_id = (select auth.uid()) and privado.pode_interagir()) or privado.is_admin()) with check ((user_id = (select auth.uid()) and privado.pode_interagir()) or privado.is_admin());
create policy curriculos_d on public.curriculos for delete to authenticated using (user_id = (select auth.uid()) or privado.is_admin());
create function privado.curriculo_visivel(u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select u = (select auth.uid()) or privado.is_admin() or exists (select 1 from public.curriculos c where c.user_id = u and c.status = 'aprovado' and privado.autor_ativo(u)) $$;
grant insert (tipo, titulo, local, ano_inicio, ano_fim, descricao), update (tipo, titulo, local, ano_inicio, ano_fim, descricao), delete on public.experiencias to authenticated;
create policy experiencias_le on public.experiencias for select using (privado.curriculo_visivel(user_id));
create policy experiencias_i on public.experiencias for insert to authenticated with check (user_id = (select auth.uid()) and privado.pode_interagir());
create policy experiencias_u on public.experiencias for update to authenticated using (user_id = (select auth.uid()) or privado.is_admin()) with check ((user_id = (select auth.uid()) and privado.pode_interagir()) or privado.is_admin());
create policy experiencias_d on public.experiencias for delete to authenticated using (user_id = (select auth.uid()) or privado.is_admin());

grant insert (tipo, titulo, descricao, instrumentos, estilos, cidade, estado, interesse, cache_id, musicos, valor_centavos), delete on public.anuncios to authenticated;
grant update (tipo, titulo, descricao, instrumentos, estilos, cidade, estado, interesse, cache_id, musicos, valor_centavos, ativo, status, motivo, denunciado) on public.anuncios to authenticated;
create policy anuncios_le on public.anuncios for select using ((status = 'aprovado' and ativo and privado.autor_ativo(user_id)) or user_id = (select auth.uid()) or privado.is_admin());
create policy anuncios_i on public.anuncios for insert to authenticated with check (user_id = (select auth.uid()) and privado.pode_interagir());
create policy anuncios_u on public.anuncios for update to authenticated using ((user_id = (select auth.uid()) and privado.pode_interagir()) or privado.is_admin()) with check ((user_id = (select auth.uid()) and privado.pode_interagir()) or privado.is_admin());
create policy anuncios_d on public.anuncios for delete to authenticated using (user_id = (select auth.uid()) or privado.is_admin());

grant insert (tipo, titulo, texto, instrumento, estilo, youtube_id, midia_path, direitos), delete on public.posts to authenticated;
grant update (tipo, titulo, texto, instrumento, estilo, youtube_id, midia_path, status, motivo, denunciado) on public.posts to authenticated;
create policy posts_le on public.posts for select using ((status = 'aprovado' and privado.autor_ativo(user_id)) or user_id = (select auth.uid()) or privado.is_admin());
create policy posts_i on public.posts for insert to authenticated with check (user_id = (select auth.uid()) and privado.pode_interagir());
create policy posts_u on public.posts for update to authenticated using ((user_id = (select auth.uid()) and privado.pode_interagir()) or privado.is_admin()) with check ((user_id = (select auth.uid()) and privado.pode_interagir()) or privado.is_admin());
create policy posts_d on public.posts for delete to authenticated using (user_id = (select auth.uid()) or privado.is_admin());

grant insert (post_id), delete on public.curtidas to authenticated;
create policy curtidas_le on public.curtidas for select to authenticated using (user_id = (select auth.uid()));
create policy curtidas_i on public.curtidas for insert to authenticated with check (user_id = (select auth.uid()) and privado.autor_ativo(user_id) and privado.post_visivel(post_id));
create policy curtidas_d on public.curtidas for delete to authenticated using (user_id = (select auth.uid()));

grant insert (post_id, texto), update (denunciado, oculto), delete on public.post_comentarios to authenticated;
create policy post_comentarios_le on public.post_comentarios for select using ((not oculto and privado.post_visivel(post_id)) or user_id = (select auth.uid()) or privado.is_admin());
create policy post_comentarios_i on public.post_comentarios for insert to authenticated with check (user_id = (select auth.uid()) and privado.pode_interagir() and privado.post_visivel(post_id));
create policy post_comentarios_u on public.post_comentarios for update to authenticated using (privado.is_admin()) with check (privado.is_admin());
create policy post_comentarios_d on public.post_comentarios for delete to authenticated using (user_id = (select auth.uid()) or privado.is_admin());

grant insert (bloqueado_id), delete on public.bloqueios to authenticated;
create policy bloqueios_le on public.bloqueios for select to authenticated using (user_id = (select auth.uid()));
create policy bloqueios_i on public.bloqueios for insert to authenticated with check (user_id = (select auth.uid()));
create policy bloqueios_d on public.bloqueios for delete to authenticated using (user_id = (select auth.uid()));
-- O administrador só lê mensagem privada que foi denunciada.
grant update (denunciado) on public.mensagens to authenticated;
create policy mensagens_le on public.mensagens for select to authenticated using ((select auth.uid()) in (de_id, para_id) or (denunciado and privado.is_admin()));
create policy mensagens_u on public.mensagens for update to authenticated using (denunciado and privado.is_admin()) with check (privado.is_admin());

revoke execute on function public.criar_pedido(text, bigint, int, jsonb), public.mudar_particular(bigint, text, text), public.enviar_mensagem(uuid, text, bigint), public.minhas_conversas(), public.ler_conversa(uuid), public.denunciar(text, text),
  public.confirmar_pedido(uuid, text, int), public.devolver_pedido(uuid, text) from public, anon, authenticated;
grant execute on function public.criar_pedido(text, bigint, int, jsonb), public.mudar_particular(bigint, text, text), public.enviar_mensagem(uuid, text, bigint), public.minhas_conversas(), public.ler_conversa(uuid), public.denunciar(text, text) to authenticated;
grant execute on function public.confirmar_pedido(uuid, text, int), public.devolver_pedido(uuid, text) to service_role;

-- ---------- arquivos da comunidade: privados até a aprovação ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('comunidade', 'comunidade', false, 52428800, array['video/mp4','video/webm','video/quicktime','audio/mpeg','audio/mp4','audio/wav','audio/x-wav','audio/ogg','image/jpeg','image/png','image/webp']);
create function privado.midia_visivel(n text) returns boolean language sql stable security definer set search_path = '' as $$
  select split_part(n, '/', 1) = (select auth.uid())::text or privado.is_admin()
    or exists (select 1 from public.posts p where p.midia_path = n and p.status = 'aprovado' and privado.autor_ativo(p.user_id))
    or exists (select 1 from public.curriculos c where c.foto_path = n and c.status = 'aprovado' and privado.autor_ativo(c.user_id)) $$;
create index curriculos_foto_idx on public.curriculos (foto_path);
create policy comunidade_le on storage.objects for select to anon, authenticated using (bucket_id = 'comunidade' and privado.midia_visivel(name));
create policy comunidade_envia on storage.objects for insert to authenticated with check (bucket_id = 'comunidade' and privado.pode_interagir() and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy comunidade_apaga on storage.objects for delete to authenticated using (bucket_id = 'comunidade' and (privado.is_admin() or (storage.foldername(name))[1] = (select auth.uid())::text));

-- Primeiro produto próprio, desligado até definirem frete e estoque.
insert into public.produtos (tipo, slug, titulo, resumo, descricao, categoria, preco_centavos, prazo_dias, isbn, ordem) values
  ('proprio', 'metodo-completo-de-guitarra-do-blues-ao-jazz', 'Método Completo de Guitarra: Do Blues ao Jazz', 'O método de Gaetano Galifi que serve de base ao Guitarra Master.', E'Autor: Gaetano Galifi.\nEditora: Irmãos Vitale.\n160 páginas, 23 x 31 cm.', 'Livros', 11700, 7, '978-85-7407-012-4', 1);
