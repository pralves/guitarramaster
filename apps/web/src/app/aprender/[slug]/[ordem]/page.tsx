import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Pagina } from '@/components/Estrutura';
import { BracoInterativo, Metronomo } from '@/components/Estudo';
import { BotaoAcao, Formulario } from '@/components/Forms';
import { YouTube } from '@/components/Secoes';
import { apagarComentario, avaliar, comentar, denunciar, marcarAula, perguntar } from '@/lib/acoes/aluno';
import { data, dataHora } from '@/lib/formatos';
import { exigirLogin } from '@/lib/sessao';
import type { Aula, Comentario, Conteudo, Curso, Material, Pergunta } from '@/lib/tipos';
import { enderecoDoVideo } from '@/lib/video';
export const metadata: Metadata = { title: 'Aula', robots: { index: false } };
export default async function Aprender({ params }: { params: Promise<{ slug: string; ordem: string }> }) {
  const { slug, ordem } = await params, { db, perfil } = await exigirLogin();
  const { data: cd } = await db.from('cursos').select('*,aulas(*)').eq('slug', slug).maybeSingle();
  const curso = cd as (Curso & { aulas: Aula[] }) | null;
  const aulas = curso?.aulas.sort((a, b) => a.ordem - b.ordem) ?? [], i = aulas.findIndex((a) => a.ordem === Number(ordem)), aula = aulas[i];
  if (!curso || !aula) notFound();
  const { data: temAcesso } = await db.rpc('meu_acesso', { p_curso: curso.id });
  if (!temAcesso && !aula.amostra) redirect(`/cursos/${slug}`);
  const [ct, mt, pg, pe, co, av, pi] = await Promise.all([
    db.from('aulas_conteudo').select('*').eq('aula_id', aula.id).maybeSingle(), db.from('materiais').select('*').eq('aula_id', aula.id).order('ordem').order('id'),
    db.from('progresso').select('aula_id').eq('concluida', true).in('aula_id', aulas.map((a) => a.id)), db.from('perguntas').select('*').eq('aula_id', aula.id).order('created_at', { ascending: false }),
    db.from('comentarios').select('*').eq('aula_id', aula.id).order('created_at', { ascending: false }).limit(100), db.from('avaliacoes').select('nota').eq('curso_id', curso.id).eq('user_id', perfil.id).maybeSingle(), db.rpc('posso_interagir')]);
  const conteudo = ct.data as Conteudo | null, video = enderecoDoVideo(conteudo), materiais = (mt.data ?? []) as Material[], perguntas = (pe.data ?? []) as Pergunta[], comentarios = (co.data ?? []) as Comentario[];
  const feitas = new Set((pg.data ?? []).map((p) => p.aula_id)), feita = feitas.has(aula.id), prox = aulas[i + 1];
  const id = <input type="hidden" name="aula_id" value={aula.id} />;
  return (
    <Pagina>
      <p className="text-sm"><Link className="elo" href={`/cursos/${slug}`}>{curso.titulo}</Link></p>
      <h1 className="titulo mt-3 text-3xl md:text-5xl">{aula.ordem}. {aula.titulo}</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1.5fr_0.5fr]">
        <div>
          {video ? <iframe src={video} title={aula.titulo} className="aspect-video w-full rounded-2xl bg-black" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
            : <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-white/10 bg-cartao p-8 text-center text-slate-300">{aula.data_hora && new Date(aula.data_hora) > new Date() ? `Aula ao vivo em ${dataHora(aula.data_hora)}` : 'O vídeo desta aula está em preparação.'}</div>}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            {conteudo?.zoom_url && <a href={conteudo.zoom_url} target="_blank" rel="noreferrer" className="btn mini">Entrar na aula ao vivo</a>}
            <form action={marcarAula}>{id}<input type="hidden" name="concluida" value={feita ? '0' : '1'} /><BotaoAcao className={feita ? 'btn2 mini' : 'btn mini'}>{feita ? 'Concluída. Desfazer' : 'Marcar como concluída'}</BotaoAcao></form>
            {prox && <Link className="elo text-sm" href={`/aprender/${slug}/${prox.ordem}`}>Próxima: {prox.titulo}</Link>}
          </div>
          {aula.descricao && <p className="mt-6 whitespace-pre-line leading-relaxed text-slate-300">{aula.descricao}</p>}
          <section className="mt-10"><h2 className="titulo text-2xl">Materiais</h2>{materiais.length ? <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">{materiais.map((m) => <li key={m.id} className="py-3">{m.tipo === 'link' ? <a className="elo" href={m.url!} target="_blank" rel="noreferrer nofollow">{m.titulo}</a> : <a className="elo" href={`/api/material/${m.id}`}>Baixar {m.titulo}</a>}</li>)}</ul> : <p className="mt-3 text-sm text-slate-400">Esta aula ainda não tem materiais.</p>}</section>
          <details className="cartao mt-10"><summary className="font-bold text-orange-300">Praticar no braço da guitarra</summary><BracoInterativo /></details>
          <section id="perguntas" className="mt-10"><h2 className="titulo text-2xl">Pergunte ao professor</h2>
            <Formulario acao={perguntar} limparAoSalvar className="mt-4">{id}<label className="rotulo">Sua pergunta<textarea className="campo" name="texto" rows={3} required minLength={3} maxLength={2000} /></label><label className="rotulo mt-4 block">Vídeo seu tocando, para o professor avaliar<input className="campo" name="video" placeholder="https://youtu.be/..." /><span className="dica block font-normal">Opcional. Envie ao YouTube como não listado e cole o link.</span></label><p className="dica mt-3">Só você e o professor veem. Se for útil para todos, ele pode mostrar à turma, sem o seu nome.</p><button className="btn mini mt-3">Enviar pergunta</button></Formulario>
            <ul className="mt-6 space-y-4">{perguntas.map((p) => <li key={p.id} className="cartao"><p className="whitespace-pre-line">{p.texto}</p>{p.video_id && p.user_id === perfil.id && <div className="mt-3 max-w-md"><YouTube id={p.video_id} titulo="Seu vídeo" /></div>}<p className="mt-1 text-xs text-slate-400">{p.user_id === perfil.id ? 'Você' : 'Pergunta da turma'}, {data(p.created_at)}</p>{p.resposta ? <p className="mt-3 whitespace-pre-line border-l-2 border-orange-400 pl-4 text-slate-200">{p.resposta}</p> : <p className="mt-3 text-sm text-orange-300">Aguardando resposta</p>}{p.resposta_video && <div className="mt-3 max-w-md"><YouTube id={p.resposta_video} titulo="Resposta do professor em vídeo" /></div>}</li>)}</ul></section>
          <section className="mt-10"><h2 className="titulo text-2xl">Comentários</h2>
            {pi.data ? <Formulario acao={comentar} limparAoSalvar className="mt-4">{id}<label className="rotulo">Comente esta aula<textarea className="campo" name="texto" rows={2} required minLength={2} maxLength={1500} /></label><button className="btn2 mini mt-3">Comentar</button></Formulario>
              : <p className="mt-3 text-sm text-slate-300">{perfil.data_nascimento ? 'Os comentários ficam disponíveis a partir dos 17 anos. Você pode usar a pergunta ao professor.' : <>Para comentar, informe sua data de nascimento em <Link className="elo" href="/conta">Minha área</Link>.</>}</p>}
            <ul className="mt-6 space-y-4">{comentarios.map((c) => <li key={c.id} className="border-b border-white/10 pb-4"><p className="text-sm font-bold">{c.autor_nome} <span className="font-normal text-slate-400">{data(c.created_at)}{c.oculto ? ', oculto pelo administrador' : ''}</span></p><p className="mt-1 whitespace-pre-line text-slate-200">{c.texto}</p>
              {c.user_id === perfil.id ? <form action={apagarComentario}><input type="hidden" name="id" value={c.id} /><BotaoAcao confirmar="Apagar este comentário?">Apagar</BotaoAcao></form> : <Formulario acao={denunciar}><input type="hidden" name="id" value={c.id} /><button className="elo text-xs">Denunciar</button></Formulario>}</li>)}</ul></section>
        </div>
        <aside className="space-y-6"><nav aria-label="Aulas do curso" className="cartao"><ol className="space-y-3 text-sm">{aulas.map((a) => <li key={a.id}><Link href={`/aprender/${slug}/${a.ordem}`} aria-current={a.id === aula.id ? 'page' : undefined} className={a.id === aula.id ? 'font-bold text-orange-300' : 'text-slate-200 hover:text-white'}>{a.ordem}. {a.titulo}{feitas.has(a.id) ? ' (concluída)' : ''}</Link></li>)}</ol><p className="mt-5 text-sm text-slate-300">{feitas.size} de {aulas.length} concluídas</p><div aria-hidden className="mt-2 h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-orange-400" style={{ width: `${Math.round((feitas.size / aulas.length) * 100)}%` }} /></div></nav>
          <Metronomo /><p className="text-sm text-slate-300">Estudou hoje? <Link className="elo" href="/conta#diario">Registre no diário</Link>.</p>
          {temAcesso && <div className="cartao"><p className="text-sm font-bold">Sua nota para o curso</p><div className="mt-3 flex gap-2">{[1, 2, 3, 4, 5].map((n) => <form key={n} action={avaliar}><input type="hidden" name="curso_id" value={curso.id} /><input type="hidden" name="nota" value={n} /><button aria-label={`Nota ${n}`} aria-pressed={av.data?.nota === n} className={`h-10 w-10 rounded-full border text-sm font-bold ${n <= (av.data?.nota ?? 0) ? 'border-orange-400 bg-orange-400 text-orange-950' : 'border-white/20 hover:border-orange-300'}`}>{n}</button></form>)}</div></div>}</aside>
      </div>
    </Pagina>
  );
}
