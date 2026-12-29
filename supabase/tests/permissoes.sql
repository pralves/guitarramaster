-- Testes de permissão. Rodar num Postgres descartável, depois das migrações.
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, m text) returns void language plpgsql as $$ begin if c is not true then raise exception 'FALHOU: %', m; end if; raise notice 'ok  %', m; end $$;
create function pg_temp.falha(s text, m text) returns void language plpgsql as $$ begin
  begin execute s; exception when others then raise notice 'ok  % (%)', m, sqlerrm; return; end; raise exception 'FALHOU (deveria recusar): %', m; end $$;
insert into privado.admins_iniciais values ('admin@exemplo.com');
insert into auth.users(id,email,raw_user_meta_data) values
 ('00000000-0000-0000-0000-000000000001','admin@exemplo.com','{"nome":"Admin"}'),
 ('00000000-0000-0000-0000-000000000002','prof@x.com','{"nome":"Prof","papel":"admin"}'),
 ('00000000-0000-0000-0000-000000000003','ana@x.com','{"nome":"Ana Paula","data_nascimento":"1990-01-01"}'),
 ('00000000-0000-0000-0000-000000000004','beto@x.com','{"nome":"Beto","data_nascimento":"2014-01-01"}'),
 ('00000000-0000-0000-0000-000000000005','caio@x.com','{"nome":"Caio","data_nascimento":"1985-01-01"}');
select pg_temp.ok((select papel='admin' from public.perfis where email ='admin@exemplo.com'),'admin inicial');
select pg_temp.ok((select papel='aluno' from public.perfis where email='prof@x.com'),'cadastro não escolhe o próprio papel');
update public.perfis set papel='professor' where email='prof@x.com';
update public.cursos set libera_em = now() - interval '1 day' where libera_em is not null;
update public.cursos set professor_id='00000000-0000-0000-0000-000000000002' where slug='fundamentos-i';
insert into public.aulas_conteudo(aula_id,video_provedor,video_id) select id,'youtube','abcdefghijk' from public.aulas;
select id as pago from public.cursos where slug='pentatonica-menor-e-penta-blues' \gset
select id as mini from public.cursos where slug='minicurso' \gset
select id as fund from public.cursos where slug='fundamentos-i' \gset
select min(id) as apago from public.aulas where curso_id=:pago \gset
select min(id) as amini from public.aulas where curso_id=:mini \gset
select min(id) as afund from public.aulas where curso_id=:fund \gset
select pg_temp.ok((select count(*)=24 from public.cursos) and (select count(*)=96 from public.aulas),'24 cursos e 96 aulas');
grant execute on all functions in schema pg_temp to anon, authenticated;
-- anônimo
set role anon;
select pg_temp.ok((select count(*)=2 from public.cursos),'anônimo vê só publicados');
select pg_temp.ok((select count(*)=8 from public.aulas),'anônimo vê a ementa publicada');
select pg_temp.falha('select * from public.aulas_conteudo','anônimo não lê vídeos');
select pg_temp.falha('select * from public.perfis','anônimo não lê perfis');
reset role;
-- Ana, sem assinatura
set role authenticated; set request.uid='00000000-0000-0000-0000-000000000003';
select pg_temp.ok((select count(*)=1 from public.perfis),'aluno vê só o próprio perfil');
select pg_temp.ok((select count(*)=4 from public.aulas_conteudo),'sem pagar, só o minicurso');
select pg_temp.falha($$update public.perfis set papel='admin'$$,'aluno não vira admin');
select pg_temp.falha($$update public.perfis set data_nascimento='1980-01-01'$$,'aluno não troca a data de nascimento');
select pg_temp.falha($$insert into public.assinaturas(user_id,curso_id,periodicidade,valor_centavos,status,valido_ate) values (auth.uid(),1,'mensal',1,'ativa',now()+interval '9 year')$$,'aluno não cria assinatura');
select pg_temp.falha(format('insert into public.comentarios(aula_id,texto) values (%s,''oi gente'')',:apago),'sem acesso não comenta');
select pg_temp.falha($$insert into public.cursos(slug,titulo) values ('x','xxx')$$,'aluno não cria curso');
select pg_temp.falha($$select * from public.painel_turma(1)$$,'aluno não vê painel da turma');
insert into public.comentarios(aula_id,texto) values (:amini,'Muito boa');
select pg_temp.ok((select autor_nome='Ana' from public.comentarios),'comentário mostra só o primeiro nome');
insert into public.perguntas(aula_id,texto) values (:amini,'Qual palheta usar?');
select pg_temp.falha(format('insert into public.perguntas(aula_id,texto,resposta) values (%s,''abc'',''x'')',:amini),'aluno não grava resposta');
update public.comentarios set oculto=true; 
select pg_temp.ok((select not oculto from public.comentarios),'aluno não oculta comentário');
reset role;
-- Beto, 12 anos
set role authenticated; set request.uid='00000000-0000-0000-0000-000000000004';
select pg_temp.falha(format('insert into public.comentarios(aula_id,texto) values (%s,''oi'')',:amini),'menor de 17 não comenta');
insert into public.perguntas(aula_id,texto) values (:amini,'Posso usar violão?');
select pg_temp.ok((select count(*)=1 from public.perguntas),'pergunta é privada');
reset role;
-- assinatura mensal da Ana e anual do Caio
insert into public.assinaturas(user_id,curso_id,periodicidade,valor_centavos,status,valido_ate) values ('00000000-0000-0000-0000-000000000003',:pago,'mensal',4900,'ativa',now()+interval '30 day');
insert into public.assinaturas(user_id,trilha_id,periodicidade,valor_centavos,status,valido_ate) select '00000000-0000-0000-0000-000000000005',id,'anual',49000,'ativa',now()+interval '1 year' from public.trilhas where slug='guitarra-essencial';
update public.cursos set status='publicado' where slug in ('fundamentos-i','fundacao-acordal-i');
set role authenticated; set request.uid='00000000-0000-0000-0000-000000000003';
select pg_temp.ok((select count(*)=8 from public.aulas_conteudo),'mensal libera só o curso assinado');
insert into public.avaliacoes(curso_id,nota) values (:pago,5);
set request.uid='00000000-0000-0000-0000-000000000005';
select pg_temp.ok((select count(*)=12 from public.aulas_conteudo),'anual libera a trilha e não a outra');
select pg_temp.ok((select count(*)=0 from public.assinaturas where user_id<>auth.uid()),'não vê assinatura alheia');
reset role;
update public.assinaturas set valido_ate=now()-interval '1 day' where curso_id is not null;
set role authenticated; set request.uid='00000000-0000-0000-0000-000000000003';
select pg_temp.ok((select count(*)=4 from public.aulas_conteudo),'vencida perde o acesso');
reset role;
-- professor
set role authenticated; set request.uid='00000000-0000-0000-0000-000000000002';
update public.cursos set titulo='Fundamentos 1' where slug='fundamentos-i';
select pg_temp.ok((select titulo='Fundamentos 1' from public.cursos where slug='fundamentos-i'),'professor edita o próprio curso');
update public.cursos set titulo='invadido' where slug='minicurso';
select pg_temp.ok((select titulo<>'invadido' from public.cursos where slug='minicurso'),'professor não edita curso alheio');
insert into public.cursos(slug,titulo,professor_id,status) values ('novo','Novo curso',auth.uid(),'em_aprovacao');
select pg_temp.falha($$update public.cursos set status='publicado' where slug='novo'$$,'professor não publica');
select pg_temp.falha($$insert into public.banners(titulo,imagem_url) values ('aa','/x')$$,'professor não cria banner');
select pg_temp.ok((select count(*)=1 from public.painel_turma(:fund)),'painel da turma do professor');
insert into storage.objects(bucket_id,name) values ('materiais', :afund||'/a.pdf');
select pg_temp.falha(format('insert into storage.objects(bucket_id,name) values (''materiais'',''%s/a.pdf'')',:amini),'professor não envia material em curso alheio');
reset role;
-- admin
set role authenticated; set request.uid='00000000-0000-0000-0000-000000000001';
update public.cursos set status='publicado' where slug='novo';
select pg_temp.ok((select status='publicado' from public.cursos where slug='novo'),'admin publica');
update public.perguntas set resposta='Média',respondida_em=now();
select pg_temp.ok((select count(*)=2 from public.perguntas where resposta is not null),'admin responde');
reset role;
\echo TODOS OS TESTES PASSARAM
set role authenticated; set request.uid='00000000-0000-0000-0000-000000000002';
with n as (insert into public.cursos(slug,titulo,professor_id) values ('volta','Curso volta',auth.uid()) returning id) select id from n;
reset role;
\echo RETORNO OK
