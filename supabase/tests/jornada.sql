-- Rodar depois de secoes.sql, na mesma sessão de dados.
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, m text) returns text language plpgsql as $$ begin if c is not true then raise exception 'FALHOU: %', m; end if; return 'ok ' || m; end $$;
create function pg_temp.falha(q text, m text) returns text language plpgsql as $$ begin execute q; raise exception 'FALHOU (deveria recusar): %', m using errcode='ZZ999'; exception when sqlstate 'ZZ999' then raise; when others then return 'ok ' || m; end $$;
grant execute on all functions in schema pg_temp to anon, authenticated, service_role;
select id admin from public.perfis where papel='admin' limit 1 \gset
select id prof from public.perfis where papel='professor' limit 1 \gset
select id beto from public.perfis where papel='aluno' and not bloqueado order by created_at limit 1 \gset
select id outro from public.perfis where papel='aluno' and not bloqueado and id<>:'beto' limit 1 \gset
delete from public.particulares p where not exists (select 1 from public.pedidos o where o.particular_id=p.id);
-- horários
set role authenticated; set request.uid=:'beto';
select pg_temp.falha('insert into public.disponibilidade(dia_semana,inicio,fim) values (1,''19:00'',''21:00'')','aluno não cria horário');
set request.uid=:'prof'; insert into public.disponibilidade(dia_semana,inicio,fim) select d,'19:00','21:00' from generate_series(0,6) d;
reset role; set role anon; set request.uid='';
select pg_temp.ok((select count(*) between 24 and 28 from public.horarios_livres(14)),'visitante vê horários livres');
select pg_temp.ok((select bool_and(h > now()+interval '24 hours') from public.horarios_livres(14) h),'horários só depois de 24 horas');
select pg_temp.ok((select count(*)=0 from public.conteudos where slug='as-cinco-notas-da-pentatonica-menor'),'pílulas em rascunho não aparecem');
select pg_temp.ok((select count(*)>=20 from public.proximos_cursos()),'calendário de próximos cursos é público');
select pg_temp.ok((select count(*)=0 from public.cursos where status='rascunho'),'o curso em rascunho continua fechado');
reset role; set role authenticated; set request.uid=:'beto';
select h livre from public.horarios_livres(14) h offset 3 limit 1 \gset
-- plano mensal
select pg_temp.falha('insert into public.particulares(objetivo,preferencias,modalidade) values (''Improvisar'',''Terças'',''mensal'')','sem plano não marca aula mensal');
select pg_temp.falha(format('insert into public.assinaturas(user_id,particular,periodicidade,valor_centavos,status,valido_ate) values (%L,true,''mensal'',100,''ativa'',now()+interval ''1 month'')',:'beto'),'aluno não cria assinatura');
reset role;
select pg_temp.falha(format('insert into public.assinaturas(user_id,particular,curso_id,periodicidade,valor_centavos) values (%L,true,1,''mensal'',100)',:'beto'),'assinatura tem um alvo só');
insert into public.assinaturas(user_id,particular,periodicidade,valor_centavos,status,valido_ate) values (:'beto',true,'mensal',40000,'ativa',now()+interval '1 month') returning id plano \gset
insert into public.pagamentos(id,assinatura_id,valor_centavos,status,pago_em) values ('jm1',:'plano',40000,'approved',now()-interval '1 minute');
update public.config_particulares set aulas_mes=2;
set role authenticated; set request.uid=:'beto';
insert into public.particulares(objetivo,preferencias,modalidade,opcoes) values ('Improvisar','Opções marcadas','mensal',array[:'livre'::timestamptz]);
select pg_temp.falha(format('update public.particulares set assinatura_id=%L',:'plano'),'aluno não liga aula ao plano na mão');
insert into public.particulares(objetivo,preferencias,modalidade) values ('Improvisar 2','Terças','mensal');
select pg_temp.falha('insert into public.particulares(objetivo,preferencias,modalidade) values (''Improvisar 3'',''Terças'',''mensal'')','respeita o limite do mês');
select pg_temp.ok((select usadas=2 and total=2 from public.meu_saldo_particular()),'saldo do plano');
select pg_temp.ok(not exists(select 1 from public.cursos c where c.status='publicado' and not c.gratuito and public.meu_acesso(c.id)),'plano de particulares não abre curso');
select id aula from public.particulares where objetivo='Improvisar' \gset
select id aula2 from public.particulares where objetivo='Improvisar 2' \gset
set request.uid=:'prof'; update public.particulares set status='confirmada',inicio=:'livre',duracao_min=60,valor_centavos=0 where id=:aula; insert into public.particulares_sala values (:aula,'https://us02web.zoom.us/j/9');
set request.uid=:'beto'; select pg_temp.ok((select count(*)=1 from public.particulares_sala where particular_id=:aula),'mensalista vê o Zoom sem pagar de novo');
select pg_temp.ok(not exists(select 1 from public.horarios_livres(14) h where h=:'livre'::timestamptz),'horário confirmado sai da lista');
select public.mudar_particular(:aula2,'cancelar'); select pg_temp.ok((select usadas=1 from public.meu_saldo_particular()),'aula cancelada volta para o saldo');
set request.uid=:'outro'; select pg_temp.ok((select count(*)=0 from public.meu_saldo_particular()),'saldo é só do dono');
-- calendário, treino e vídeo
set request.uid=:'beto'; select a.id amostra from public.aulas a join public.cursos c on c.id=a.curso_id where c.slug='minicurso' order by a.id limit 1 \gset
insert into public.perguntas(aula_id,texto,video_id) values (:amostra,'Avalia meu vídeo?','abcdefghijk');
reset role; update public.perguntas set visivel_turma=true where video_id is not null;
set role authenticated; set request.uid=:'outro'; select pg_temp.ok((select count(*)=0 from public.perguntas where video_id is not null),'vídeo do aluno não aparece para a turma');
set request.uid=:'prof'; insert into public.cursos(slug,titulo,professor_id,em_breve) values ('teste-breve','Teste breve',:'prof',true);
select pg_temp.ok((select not em_breve from public.cursos where slug='teste-breve'),'professor não anuncia sem o administrador');
set request.uid=:'beto'; insert into public.treinos(minutos,foco) values (30,'Escalas');
select pg_temp.falha('insert into public.treinos(dia,minutos) values (current_date+5,30)','não registra treino no futuro');
set request.uid=:'outro'; select pg_temp.ok((select count(*)=0 from public.treinos),'diário é particular');
select pg_temp.falha(format('insert into public.treinos(user_id,minutos) values (%L,10)',:'beto'),'não escreve no diário alheio');
reset role;
\echo JORNADA OK
