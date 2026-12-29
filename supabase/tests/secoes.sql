-- Permissões das novas seções. Rodar depois de permissoes.sql, no mesmo Postgres descartável.
\set ON_ERROR_STOP 1
\set admin '00000000-0000-0000-0000-000000000001'
\set prof '00000000-0000-0000-0000-000000000002'
\set ana '00000000-0000-0000-0000-000000000003'
\set beto '00000000-0000-0000-0000-000000000004'
\set caio '00000000-0000-0000-0000-000000000005'
create function pg_temp.ok(c boolean, m text) returns void language plpgsql as $$ begin if c is not true then raise exception 'FALHOU: %', m; end if; raise notice 'ok  %', m; end $$;
create function pg_temp.falha(s text, m text) returns void language plpgsql as $$ begin
  begin execute s; exception when others then raise notice 'ok  % (%)', m, sqlerrm; return; end; raise exception 'FALHOU (deveria recusar): %', m; end $$;
-- admin cria conteúdo
set role authenticated; set request.uid=:'admin';
insert into public.conteudos(tipo,slug,titulo,convidado_nome,publicado) values ('entrevista','e1','Entrevista um','Convidado',true),('entrevista','e2','Rascunho dois','Convidado',false);
insert into public.conteudos(tipo,slug,titulo,tema,publicado,publicado_em) values ('blog','b1','Tríades','teoria',true,now()),('blog','b2','Futuro','teoria',true,now()+interval '1 day');
select pg_temp.falha($$insert into public.conteudos(tipo,slug,titulo) values ('blog','b3','Sem tema')$$,'pílula exige tema');
select pg_temp.falha($$insert into public.produtos(tipo,slug,titulo,ativo) values ('afiliado','x','Sem link',true)$$,'afiliado ativo exige link');
select pg_temp.falha($$insert into public.produtos(tipo,slug,titulo,link_afiliado) values ('afiliado','x','Link errado','https://mercadolivre.com.br.golpe.com/x')$$,'link de afiliado só do Mercado Livre');
insert into public.produtos(tipo,slug,titulo,link_afiliado,ativo) values ('afiliado','corda','Cordas 010','https://mercadolivre.com/sec/1AbC',true);
insert into public.produtos(tipo,slug,titulo,preco_centavos,frete_centavos,estoque,ativo) values ('proprio','livro','Livro teste',11700,2500,2,true);
insert into public.workshops(slug,titulo,inicio,local_nome,vagas,preco_centavos,publicado) values ('w1','Workshop um',now()+interval '10 day','Estúdio',1,15000,true),('w2','Workshop grátis',now()+interval '10 day','Estúdio',1,0,true);
reset role;
select id livro from public.produtos where slug='livro' \gset
select id corda from public.produtos where slug='corda' \gset
select id w1 from public.workshops where slug='w1' \gset
select id w2 from public.workshops where slug='w2' \gset
select id baile from public.tabela_cache where servico='Baile' \gset
-- visitante
set role anon; set request.uid='';
select pg_temp.ok((select count(*)=2 from public.conteudos),'visitante só vê conteúdo publicado e no prazo');
select pg_temp.ok((select count(*)=2 from public.produtos),'visitante só vê produto ativo');
select pg_temp.falha('select * from public.pedidos','visitante não lê pedidos');
select pg_temp.falha('select * from public.mensagens','visitante não lê mensagens');
select pg_temp.falha(format('select public.criar_pedido(''produto'',%s)',:livro),'visitante não compra sem conta');
reset role;
-- professor não mexe no que é do administrador
set role authenticated; set request.uid=:'prof';
select pg_temp.falha($$insert into public.conteudos(tipo,slug,titulo,tema) values ('blog','p1','Do professor','teoria')$$,'só o administrador posta no videoblog');
delete from public.produtos; select pg_temp.ok((select count(*)=2 from public.produtos),'professor não apaga produto');
reset role;
-- associada publica
set role authenticated; set request.uid=:'ana';
insert into public.posts(tipo,titulo,texto,direitos) values ('texto','Meu solo','Gravei um solo de blues hoje.',true);
select pg_temp.ok((select status='pendente' and autor_nome='Ana' from public.posts),'publicação nasce pendente');
select pg_temp.falha($$insert into public.posts(tipo,titulo,youtube_id,direitos) values ('video','Sem direitos','UJhs4JX5Wsc',false)$$,'exige declaração de direitos');
select pg_temp.falha($$insert into public.posts(tipo,titulo,direitos) values ('video','Sem vídeo',true)$$,'vídeo exige arquivo ou link');
select pg_temp.falha($$insert into public.posts(tipo,titulo,midia_path,direitos) values ('audio','De outro','00000000-0000-0000-0000-000000000005/a.mp3',true)$$,'não usa arquivo de outra pessoa');
insert into public.posts(tipo,titulo,midia_path,direitos) values ('audio','Meu áudio',:'ana'||'/a.mp3',true);
insert into storage.objects(bucket_id,name) values ('comunidade',:'ana'||'/a.mp3');
select pg_temp.falha(format('insert into storage.objects(bucket_id,name) values (''comunidade'',''%s/x.mp3'')',:'caio'),'não envia arquivo na pasta alheia');
update public.posts set status='aprovado'; select pg_temp.ok((select bool_and(status='pendente') from public.posts),'autora não aprova a própria publicação');
insert into public.curriculos(slug,nome_artistico,instrumentos,estado) values ('ana-blues','Ana Blues','{Guitarra}','RJ');
insert into public.experiencias(tipo,titulo,ano_inicio) values ('banda','Banda X',2015);
insert into public.anuncios(tipo,titulo,descricao,cidade,estado,interesse) values ('formar_banda','Banda de blues na Tijuca','Procuro gente para tocar blues.','Rio de Janeiro','RJ','amador');
select pg_temp.falha(format($$insert into public.anuncios(tipo,titulo,descricao,cidade,estado,interesse,cache_id,valor_centavos) values ('ofereco_show','Toco em baile','Toco em bailes e festas.','Rio','RJ','profissional',%s,50000)$$,:baile),'cachê abaixo da tabela é recusado');
select pg_temp.falha($$insert into public.anuncios(tipo,titulo,descricao,cidade,estado,interesse) values ('ofereco_show','Toco em baile','Toco em bailes e festas.','Rio','RJ','profissional')$$,'oferta profissional exige cachê');
insert into public.anuncios(tipo,titulo,descricao,cidade,estado,interesse,cache_id,valor_centavos) values ('ofereco_show','Toco em baile','Toco em bailes e festas.','Rio','RJ','profissional',:baile,86000);
reset role;
select id post from public.posts where tipo='texto' \gset
select id anuncio from public.anuncios where tipo='formar_banda' \gset
set role anon; set request.uid='';
select pg_temp.ok((select count(*) from public.posts)+(select count(*) from public.anuncios)+(select count(*) from public.curriculos)+(select count(*) from public.experiencias)=0,'nada pendente aparece ao público');
reset role; grant select on storage.objects to anon; set role anon;
select pg_temp.ok((select count(*)=0 from storage.objects where bucket_id='comunidade'),'arquivo pendente é privado');
reset role;
-- caio não mexe no que é da ana; beto (menor) não publica
set role authenticated; set request.uid=:'caio';
delete from public.posts; delete from public.anuncios; delete from public.curriculos;
select pg_temp.falha(format('select public.enviar_mensagem(''%s'',''Oi, Ana'')',:'ana'),'não escreve para quem ainda não foi aprovado');
set request.uid=:'beto';
select pg_temp.falha($$insert into public.posts(tipo,titulo,texto,direitos) values ('texto','Oi gente','Texto do Beto aqui.',true)$$,'até 16 anos não publica');
select pg_temp.falha($$insert into public.anuncios(tipo,titulo,descricao,cidade,estado,interesse) values ('formar_banda','Banda do Beto','Procuro gente para tocar.','Rio','RJ','amador')$$,'até 16 anos não anuncia');
select pg_temp.falha(format('insert into storage.objects(bucket_id,name) values (''comunidade'',''%s/x.mp3'')',:'beto'),'até 16 anos não envia arquivo');
-- admin aprova
set request.uid=:'admin';
select pg_temp.ok((select count(*)=2 from public.posts) and (select count(*)=2 from public.anuncios),'outro usuário não apagou nada');
update public.posts set status='aprovado'; update public.anuncios set status='aprovado'; update public.curriculos set status='aprovado';
reset role; set role anon; set request.uid='';
select pg_temp.ok((select count(*)=2 from public.posts) and (select count(*)=2 from public.anuncios) and (select count(*)=1 from public.experiencias),'aprovado aparece ao público');
select pg_temp.ok((select count(*)=1 from storage.objects where bucket_id='comunidade'),'arquivo aprovado pode ser visto');
reset role;
-- interação
set role authenticated; set request.uid=:'caio';
insert into public.curtidas(post_id) values (:post); insert into public.post_comentarios(post_id,texto) values (:post,'Muito bom');
select pg_temp.ok((select curtidas=1 from public.posts where id=:post),'curtida conta');
select pg_temp.falha(format('update public.posts set curtidas=99 where id=%s',:post),'ninguém altera curtidas');
select public.enviar_mensagem(:'ana','Quero tocar com você',:anuncio);
select public.denunciar('post',:'post');
set request.uid=:'ana';
select pg_temp.ok((select novas=1 and nome='Caio' from public.minhas_conversas()),'mensagem chega');
select public.enviar_mensagem(:'caio','Vamos marcar'); 
select pg_temp.ok((select denunciado from public.posts where id=:post),'denúncia registrada');
update public.posts set denunciado=false where id=:post; select pg_temp.ok((select denunciado from public.posts where id=:post),'autora não apaga a denúncia');
update public.anuncios set ativo=false where id=:anuncio; select pg_temp.ok((select status='aprovado' and not ativo from public.anuncios where id=:anuncio),'pausar não exige nova aprovação');
update public.anuncios set ativo=true, titulo='Banda de blues e soul' where id=:anuncio; select pg_temp.ok((select status='pendente' from public.anuncios where id=:anuncio),'editar volta para aprovação');
update public.experiencias set titulo='Banda Y'; select pg_temp.ok((select status='pendente' from public.curriculos),'mudar experiência volta para aprovação');
insert into public.bloqueios(bloqueado_id) values (:'caio');
set request.uid=:'caio';
select pg_temp.falha(format('select public.enviar_mensagem(''%s'',''Oi de novo'')',:'ana'),'bloqueado não escreve');
set request.uid=:'admin';
select pg_temp.ok((select count(*)=0 from public.mensagens),'administrador não lê conversa privada');
set request.uid=:'ana'; select public.denunciar('mensagem',(select id::text from public.mensagens where para_id=:'ana'));
set request.uid=:'admin'; select pg_temp.ok((select count(*)=1 from public.mensagens),'administrador lê só a mensagem denunciada');
update public.mensagens set denunciado=false; select pg_temp.ok((select count(*)=0 from public.mensagens),'administrador encerra a denúncia');
-- pedidos
set request.uid=:'ana';
select pg_temp.falha(format('select public.criar_pedido(''produto'',%s)',:corda),'produto afiliado não é vendido aqui');
select pg_temp.falha(format('select public.criar_pedido(''produto'',%s,1,''{"nome":"Ana"}'')',:livro),'exige endereço completo');
\set fim '{"nome":"Ana","telefone":"21999999999","cep":"22210-050","rua":"Rua A","numero":"1","bairro":"Flamengo","cidade":"Rio","uf":"RJ","extra":"x"}'
select public.criar_pedido('produto',:livro,2,:'fim') ped \gset
select pg_temp.ok((select valor_centavos=23400 and frete_centavos=2500 and status='pendente' and not endereco ? 'extra' from public.pedidos where id=:'ped'),'preço e frete saem do banco');
select pg_temp.falha($$select public.confirmar_pedido((select id from public.pedidos limit 1),'1',99999)$$,'cliente não confirma o próprio pagamento');
update public.pedidos set status='pago'; select pg_temp.ok((select status='pendente' from public.pedidos where id=:'ped'),'cliente não muda a situação');
set request.uid=:'caio';
select pg_temp.falha(format('select public.criar_pedido(''produto'',%s,1,''%s'')',:livro,:'fim'),'estoque reservado por 1 hora');
select pg_temp.ok((select count(*)=0 from public.pedidos),'cliente não vê pedido alheio');
select public.criar_pedido('workshop',:w1); select public.criar_pedido('workshop',:w2);
select pg_temp.ok((select status='pago' from public.pedidos where workshop_id=:w2),'inscrição gratuita é imediata');
set request.uid=:'ana'; select pg_temp.falha(format('select public.criar_pedido(''workshop'',%s)',:w1),'respeita as vagas');
reset role; set role service_role;
select pg_temp.falha(format('select public.confirmar_pedido(''%s'',''p1'',100)',:'ped'),'valor menor é recusado');
select pg_temp.ok(public.confirmar_pedido(:'ped','p1',25900),'pagamento confirma o pedido');
select pg_temp.ok(not public.confirmar_pedido(:'ped','p1',25900),'aviso repetido não conta duas vezes');
select pg_temp.ok((select estoque=0 from public.produtos where id=:livro),'baixa o estoque');
select public.devolver_pedido(:'ped','p1');
select pg_temp.ok((select estoque=2 from public.produtos where id=:livro),'devolução repõe o estoque');
reset role;
-- particulares
set role authenticated; set request.uid=:'beto';
insert into public.particulares(instrumento,objetivo,preferencias) values ('Guitarra','Improvisar melhor','Terças à noite');
update public.particulares set status='confirmada'; select pg_temp.ok((select status='solicitada' from public.particulares),'aluno não confirma a aula');
set request.uid=:'caio'; select pg_temp.ok((select count(*)=0 from public.particulares),'aluno não vê aula alheia');
set request.uid=:'prof'; update public.particulares set status='confirmada',inicio=now()+interval '2 day',valor_centavos=12000;
insert into public.particulares_sala select id,'https://us02web.zoom.us/j/1' from public.particulares;
set request.uid=:'beto'; select id aula from public.particulares \gset
select pg_temp.ok((select count(*)=0 from public.particulares_sala),'link do Zoom só depois de pagar');
select public.criar_pedido('particular',:aula) pp \gset
reset role; set role service_role; select public.confirmar_pedido(:'pp','p2',12000); reset role;
set role authenticated; set request.uid=:'beto'; select pg_temp.ok((select count(*)=1 from public.particulares_sala),'pago, o link aparece');
select pg_temp.falha(format('select public.mudar_particular(%s,''cancelar'')',:aula),'aula paga não se cancela sozinha');
select public.mudar_particular(:aula,'remarcar','Quintas às 19h'); select pg_temp.ok((select status='solicitada' from public.particulares),'remarca com mais de 24 horas');
set request.uid=:'prof'; update public.particulares set status='confirmada',inicio=now()+interval '3 hour';
set request.uid=:'beto'; select pg_temp.falha(format('select public.mudar_particular(%s,''remarcar'',''Sexta'')',:aula),'não remarca a menos de 24 horas');
-- conta bloqueada some
set request.uid=:'admin'; update public.perfis set bloqueado=true where id=:'ana';
reset role; set role anon; set request.uid='';
select pg_temp.ok((select count(*)=0 from public.posts),'publicações de conta bloqueada somem');
reset role;
\echo SECOES OK
