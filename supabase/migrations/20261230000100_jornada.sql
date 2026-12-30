-- Particulares mensais, horários do professor, vitrine, próximos cursos, vídeo para avaliação e diário de estudo.

-- ---------- assinatura de aulas particulares ----------
alter table public.assinaturas add column particular boolean not null default false;
alter table public.assinaturas drop constraint assinaturas_check;
alter table public.assinaturas add constraint assinaturas_alvo check (num_nonnulls(curso_id, trilha_id) + particular::int = 1);
alter table public.config_particulares add column valor_mensal_centavos int check (valor_mensal_centavos > 0), add column aulas_mes int not null default 4 check (aulas_mes between 1 and 20);
alter table public.particulares add column modalidade text not null default 'avulsa' check (modalidade in ('avulsa', 'mensal')),
  add column opcoes timestamptz[] not null default '{}' check (cardinality(opcoes) <= 3), add column assinatura_id uuid references public.assinaturas (id) on delete set null;
create index particulares_assinatura_idx on public.particulares (assinatura_id);
grant insert (modalidade, opcoes) on public.particulares to authenticated;

create function privado.saldo_particular(u uuid) returns table (assinatura uuid, ate timestamptz, total int, usadas int) language sql stable security definer set search_path = '' as $$
  select a.id, a.valido_ate, c.aulas_mes, (select count(*) from public.particulares p where p.assinatura_id = a.id and p.status not in ('recusada', 'cancelada')
      and p.created_at >= coalesce((select max(g.pago_em) from public.pagamentos g where g.assinatura_id = a.id and g.status = 'approved'), a.created_at))::int
  from public.assinaturas a cross join public.config_particulares c
  where a.user_id = u and a.particular and a.status in ('ativa', 'cancelada') and a.valido_ate > now() order by a.valido_ate desc limit 1 $$;
create function public.meu_saldo_particular() returns table (assinatura uuid, ate timestamptz, total int, usadas int) language sql stable security definer set search_path = '' as $$
  select * from privado.saldo_particular((select auth.uid())) $$;

create function privado.tg_particular_mensal() returns trigger language plpgsql security definer set search_path = '' as $$
declare s record;
begin
  new.assinatura_id := null;
  if new.modalidade = 'mensal' then
    perform 1 from public.assinaturas where user_id = new.user_id and particular for update;
    select * into s from privado.saldo_particular(new.user_id);
    if s.assinatura is null then raise exception 'Para marcar aulas do plano mensal, assine o plano primeiro.'; end if;
    if s.usadas >= s.total then raise exception 'Você já marcou as % aulas deste mês. Peça uma aula avulsa ou espere a renovação.', s.total; end if;
    new.assinatura_id := s.assinatura;
  end if;
  return new;
end $$;
create trigger particulares_mensal before insert on public.particulares for each row execute function privado.tg_particular_mensal();

-- Paga por pedido avulso ou incluída no plano mensal.
create or replace function privado.particular_paga(p bigint) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pedidos o where o.particular_id = p and o.status = 'pago')
    or exists (select 1 from public.particulares x join public.assinaturas a on a.id = x.assinatura_id where x.id = p and a.status in ('ativa', 'cancelada') and a.valido_ate > now()) $$;

create or replace function public.mudar_particular(p_id bigint, p_acao text, p_preferencias text default null) returns void language plpgsql security definer set search_path = '' as $$
declare a public.particulares;
begin
  select * into a from public.particulares where id = p_id and user_id = auth.uid() and status in ('solicitada', 'confirmada') for update;
  if not found then raise exception 'Aula não encontrada.'; end if;
  if a.status = 'confirmada' and a.inicio < now() + interval '24 hours' then raise exception 'Faltam menos de 24 horas para a aula. Fale com o professor.'; end if;
  if p_acao = 'cancelar' then
    if exists (select 1 from public.pedidos o where o.particular_id = a.id and o.status = 'pago') then raise exception 'Esta aula já está paga. Peça o reembolso por e-mail ou remarque.'; end if;
    update public.particulares set status = 'cancelada' where id = a.id;
  elsif p_acao = 'remarcar' then
    if length(coalesce(trim(p_preferencias), '')) < 3 then raise exception 'Escreva os novos dias e horários.'; end if;
    update public.particulares set status = 'solicitada', inicio = null, opcoes = '{}', preferencias = left(trim(p_preferencias), 500) where id = a.id;
  else raise exception 'Ação inválida.'; end if;
end $$;

-- ---------- horários em que o professor atende ----------
create table public.disponibilidade (
  id bigint generated always as identity primary key,
  dia_semana int not null check (dia_semana between 0 and 6),
  inicio time not null,
  fim time not null,
  check (fim > inicio), unique (dia_semana, inicio)
);
-- Horários livres a partir de 24 horas, sem conflito com particulares confirmadas, aulas ao vivo e workshops.
create function public.horarios_livres(p_dias int default 14) returns setof timestamptz language sql stable security definer set search_path = '' as $$
  with c as (select duracao_min * interval '1 minute' as d from public.config_particulares where aberta),
  dias as (select (now() at time zone 'America/Sao_Paulo')::date + n as dia from generate_series(1, least(greatest(p_dias, 1), 45)) n),
  vagos as (select (g at time zone 'America/Sao_Paulo') as h, c.d from c, dias join public.disponibilidade x on x.dia_semana = extract(dow from dias.dia)::int, generate_series(dias.dia + x.inicio, dias.dia + x.fim - c.d, c.d) g)
  select distinct v.h from vagos v where v.h > now() + interval '24 hours'
    and not exists (select 1 from public.particulares p where p.status = 'confirmada' and p.inicio < v.h + v.d and p.inicio + coalesce(p.duracao_min, 60) * interval '1 minute' > v.h)
    and not exists (select 1 from public.aulas l join public.cursos k on k.id = l.curso_id where k.status = 'publicado' and l.data_hora < v.h + v.d and l.data_hora + coalesce(l.duracao_min, 60) * interval '1 minute' > v.h)
    and not exists (select 1 from public.workshops w where w.publicado and w.inicio < v.h + v.d and coalesce(w.fim, w.inicio + interval '3 hours') > v.h)
  order by 1 $$;

-- ---------- vitrine e calendário de próximos cursos ----------
alter table public.produtos add column destaque boolean not null default false;
alter table public.cursos add column em_breve boolean not null default false;
-- Anunciar no calendário também é decisão do administrador.
create function privado.tg_curso_em_breve() returns trigger language plpgsql set search_path = '' as $$
begin
  if not privado.confiavel() then new.em_breve := case when tg_op = 'INSERT' then false else old.em_breve end; end if;
  return new;
end $$;
create trigger cursos_em_breve before insert or update on public.cursos for each row execute function privado.tg_curso_em_breve();
create function public.proximos_cursos() returns table (id bigint, titulo text, nivel text, resumo text, trilha text, formato public.formato_curso, inicio date, aulas bigint, temas text[]) language sql stable security definer set search_path = '' as $$
  select c.id, c.titulo, c.nivel, c.resumo, t.nome, c.formato, c.inicio, (select count(*) from public.aulas a where a.curso_id = c.id), array(select a.titulo from public.aulas a where a.curso_id = c.id order by a.ordem)
  from public.cursos c left join public.trilhas t on t.id = c.trilha_id where c.em_breve and c.status in ('rascunho', 'em_aprovacao') and c.inicio >= current_date order by c.inicio, c.ordem $$;

-- ---------- vídeo do aluno para o professor avaliar ----------
alter table public.perguntas add column video_id text check (video_id ~ '^[A-Za-z0-9_-]{11}$'), add column resposta_video text check (resposta_video ~ '^[A-Za-z0-9_-]{11}$');
grant insert (video_id) on public.perguntas to authenticated;
grant update (resposta_video) on public.perguntas to authenticated;

-- Pergunta com vídeo do aluno nunca é mostrada à turma.
drop policy perguntas_le on public.perguntas;
create policy perguntas_le on public.perguntas for select to authenticated using (user_id = (select auth.uid()) or privado.gere_aula(aula_id) or (visivel_turma and video_id is null and privado.tem_acesso_aula(aula_id)));

-- ---------- diário de estudo ----------
create table public.treinos (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  dia date not null default (now() at time zone 'America/Sao_Paulo')::date check (dia >= '2026-01-01'),
  minutos int not null check (minutos between 1 and 600),
  foco text check (length(foco) <= 80),
  created_at timestamptz not null default now()
);
create index treinos_user_idx on public.treinos (user_id, dia desc);

do $$ declare t text; begin
  foreach t in array array['disponibilidade', 'treinos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
revoke insert on public.treinos from authenticated;
grant insert (dia, minutos, foco) on public.treinos to authenticated;
create policy disponibilidade_le on public.disponibilidade for select to authenticated using (true);
create policy disponibilidade_i on public.disponibilidade for insert to authenticated with check (privado.is_professor());
create policy disponibilidade_d on public.disponibilidade for delete to authenticated using (privado.is_professor());
create policy treinos_le on public.treinos for select to authenticated using (user_id = (select auth.uid()));
create policy treinos_i on public.treinos for insert to authenticated with check (user_id = (select auth.uid()) and dia <= (now() at time zone 'America/Sao_Paulo')::date);
create policy treinos_d on public.treinos for delete to authenticated using (user_id = (select auth.uid()));
revoke execute on function public.meu_saldo_particular() from public, anon;
grant execute on function public.meu_saldo_particular() to authenticated;
grant execute on function public.horarios_livres(int), public.proximos_cursos() to anon, authenticated;

update public.cursos set em_breve = true where status = 'rascunho' and inicio is not null;

-- Rascunhos de pílulas: só aparecem quando o administrador revisar e publicar.
insert into public.conteudos (tipo, tema, slug, titulo, resumo, corpo, publicado) values
('blog', 'guitarra', 'as-cinco-notas-da-pentatonica-menor', 'As cinco notas da pentatônica menor', 'De onde vem a escala mais usada no blues e no rock, e como achá-la em qualquer tom.', E'A escala pentatônica menor tem cinco notas: tônica, terça menor, quarta justa, quinta justa e sétima menor. Em Lá menor, são Lá, Dó, Ré, Mi e Sol.\n\nEla nasce da escala menor natural sem o segundo e o sexto graus. São justamente as notas que formam semitons com as vizinhas, e por isso a pentatônica soa bem com tanta facilidade: quase não há choque com os acordes do tom.\n\nPara mudar de tom, o desenho não muda. Basta levar a tônica para outra casa. Em Mi menor, por exemplo, as notas passam a ser Mi, Sol, Lá, Si e Ré.\n\nExperimente: toque as cinco notas devagar, com o metrônomo em 60, dizendo em voz alta o nome de cada uma. Quando você sabe onde está a tônica, a escala deixa de ser um desenho e vira música.', false),
('blog', 'guitarra', 'blue-note-a-nota-que-faltava', 'Blue note: a nota que faltava', 'O que muda quando a quinta diminuta entra na pentatônica menor.', E'Acrescente uma única nota à pentatônica menor, a quinta diminuta, e você tem a escala penta blues. Em Lá menor, essa nota é Mi bemol, entre o Ré e o Mi.\n\nEla cria tensão. Parada, pede para se mover; por isso costuma funcionar melhor como passagem, subindo para a quinta justa ou descendo para a quarta.\n\nExperimente: toque Ré, Mi bemol e Mi em sequência, terminando no Mi. Depois faça o caminho de volta, até o Ré. Ouça como a frase só descansa quando sai da blue note.', false),
('blog', 'teoria', 'intervalos-a-distancia-entre-duas-notas', 'Intervalos: a distância entre duas notas', 'A base para entender escalas, acordes e cifras.', E'Intervalo é a distância entre duas notas. Na guitarra, uma casa vale um semitom e duas casas valem um tom.\n\nAlguns intervalos para reconhecer primeiro: terça menor, 3 semitons; terça maior, 4 semitons; quinta justa, 7 semitons; oitava, 12 semitons.\n\nA terça é a nota que diz se um acorde é maior ou menor. Dó, Mi e Sol formam Dó maior. Troque o Mi por Mi bemol e o acorde vira Dó menor.\n\nExperimente: escolha uma nota na sexta corda e encontre a quinta justa dela. Está na corda ao lado, duas casas à frente. Esse é o desenho do power chord.', false),
('blog', 'teoria', 'como-ler-uma-cifra', 'Como ler uma cifra', 'O que querem dizer as letras, o m, o 7 e os números depois dele.', E'As letras indicam a nota principal do acorde: A é Lá, B é Si, C é Dó, D é Ré, E é Mi, F é Fá e G é Sol.\n\nSozinha, a letra indica acorde maior. O "m" minúsculo indica acorde menor. O 7 acrescenta a sétima menor, e o 7M acrescenta a sétima maior.\n\nOs números 9, 11 e 13 são extensões: notas acrescentadas acima da sétima, que dão cor sem mudar a função do acorde.\n\nQuando aparece uma barra, como em C/E, a segunda letra é o baixo: um acorde de Dó maior com Mi na nota mais grave.', false),
('blog', 'musica', 'os-12-compassos-do-blues', 'Os 12 compassos do blues', 'A forma mais tocada em jam sessions, explicada com três acordes.', E'A forma mais comum do blues tem 12 compassos e três acordes, construídos sobre o primeiro, o quarto e o quinto graus do tom. Em Lá, são A7, D7 e E7.\n\nUma versão básica: quatro compassos de A7, dois de D7, dois de A7, um de E7, um de D7 e dois de A7. No último compasso, é comum voltar ao E7 para preparar a repetição.\n\nConhecer a forma é o que permite entrar numa jam sem combinar nada além do tom e do andamento.\n\nExperimente: grave a base no celular e improvise por cima com a pentatônica menor de Lá. Conte os compassos em voz baixa até sentir a volta chegando.', false),
('blog', 'musica', 'estudar-com-metronomo-sem-sofrer', 'Estudar com metrônomo sem sofrer', 'Um roteiro de 15 minutos para ganhar precisão antes de velocidade.', E'O metrônomo mostra o que a pressa esconde. Comece num andamento em que você consiga tocar o trecho sem nenhum erro, mesmo que pareça lento demais.\n\nCinco minutos: uma nota por clique, prestando atenção no som de cada nota.\n\nCinco minutos: duas notas por clique, com palhetada alternada, sem tensão nas mãos.\n\nCinco minutos: um trecho de música de que você gosta, ainda devagar.\n\nSó aumente o andamento, de 4 em 4 batidas por minuto, depois de tocar três vezes seguidas sem erro. Se errar, volte um passo. Velocidade é consequência.', false);
