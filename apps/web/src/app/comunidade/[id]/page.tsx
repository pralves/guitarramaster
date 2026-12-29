import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Pagina } from '@/components/Estrutura';
import { BotaoAcao, Formulario } from '@/components/Forms';
import { Denunciar, Excluir, Situacao, Voltar, YouTube } from '@/components/Secoes';
import { comentarPost, curtir } from '@/lib/acoes/comunidade';
import { data } from '@/lib/formatos';
import { sessao } from '@/lib/sessao';
import { NOME_POST, type Post } from '@/lib/tipos';
type P = { params: Promise<{ id: string }> };
type C = { id: number; user_id: string; autor_nome: string; texto: string; oculto: boolean; created_at: string };
const buscar = async (id: string) => { const { db, perfil } = await sessao(), { data: d } = await db.from('posts').select('*').eq('id', Number(id) || 0).maybeSingle(); return { db, perfil, p: d as Post | null }; };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { p } = await buscar((await params).id); return p ? { title: p.titulo, description: p.texto?.slice(0, 160) } : {}; }
export default async function Publicacao({ params }: P) {
  const { id } = await params, { db, perfil, p } = await buscar(id); if (!p) notFound();
  const [{ data: cs }, { data: gostei }, { data: posso }, { data: cv }] = await Promise.all([db.from('post_comentarios').select('*').eq('post_id', p.id).order('created_at').limit(200), perfil ? db.from('curtidas').select('post_id').eq('post_id', p.id).eq('user_id', perfil.id).maybeSingle() : Promise.resolve({ data: null }), perfil ? db.rpc('posso_interagir') : Promise.resolve({ data: false }), db.from('curriculos').select('slug').eq('user_id', p.user_id).eq('status', 'aprovado').maybeSingle()]);
  const entrar = `/entrar?proximo=/comunidade/${p.id}`, dono = perfil?.id === p.user_id;
  return <Pagina><Voltar href="/comunidade">Comunidade</Voltar><article className="mt-4 max-w-3xl"><p className="text-sm font-semibold text-orange-300">{[NOME_POST[p.tipo], p.instrumento, p.estilo].filter(Boolean).join(', ')}</p><h1 className="titulo mt-3 text-4xl md:text-5xl">{p.titulo}{p.status !== 'aprovado' && <Situacao status={p.status} motivo={p.motivo} />}</h1><p className="mt-4 text-sm text-slate-400">{cv ? <Link className="elo" href={`/musicos/${cv.slug}`}>{p.autor_nome}</Link> : p.autor_nome}, {data(p.created_at)}</p>
      <div className="mt-8">{p.youtube_id ? <YouTube id={p.youtube_id} titulo={p.titulo} /> : p.midia_path && (p.tipo === 'video' ? <video src={`/api/midia/${p.midia_path}`} controls playsInline preload="metadata" className="max-h-[80vh] w-full rounded-2xl bg-black" /> : <audio src={`/api/midia/${p.midia_path}`} controls preload="metadata" className="w-full" />)}</div>
      {p.texto && <p className="mt-6 whitespace-pre-line leading-relaxed text-slate-200">{p.texto}</p>}
      {p.status === 'aprovado' && <div className="mt-8 flex flex-wrap items-center gap-6">{perfil ? <form action={curtir}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="curtido" value={gostei ? '1' : '0'} /><BotaoAcao className={gostei ? 'btn mini' : 'btn2 mini'}>{gostei ? 'Você curtiu' : 'Curtir'}{p.curtidas ? ` (${p.curtidas})` : ''}</BotaoAcao></form> : <Link className="btn2 mini" href={entrar}>Curtir{p.curtidas ? ` (${p.curtidas})` : ''}</Link>}{perfil && !dono && <Denunciar tipo="post" id={p.id} />}{dono && <Link className="elo text-sm" href="/conta/publicacoes">Editar</Link>}</div>}
      {p.status === 'aprovado' && <section className="mt-10"><h2 className="titulo text-2xl">Comentários</h2>{posso ? <Formulario acao={comentarPost} limparAoSalvar className="mt-4"><input type="hidden" name="id" value={p.id} /><label className="rotulo">Seu comentário<textarea className="campo" name="texto" rows={2} required minLength={2} maxLength={1000} /></label><button className="btn2 mini mt-3">Comentar</button></Formulario> : <p className="mt-3 text-sm text-slate-300">{perfil ? 'Os comentários ficam disponíveis a partir dos 17 anos, com a data de nascimento informada em Minha área.' : <><Link className="elo" href={entrar}>Entre</Link> para comentar.</>}</p>}
        <ul className="mt-6 space-y-4">{((cs ?? []) as C[]).map((c) => <li key={c.id} className="border-b border-white/10 pb-4"><p className="text-sm font-bold">{c.autor_nome} <span className="font-normal text-slate-400">{data(c.created_at)}{c.oculto ? ', oculto pelo administrador' : ''}</span></p><p className="mt-1 whitespace-pre-line text-slate-200">{c.texto}</p>{perfil && (c.user_id === perfil.id || perfil.papel === 'admin' ? <Excluir tabela="post_comentarios" id={c.id} texto="Excluir comentário" /> : <Denunciar tipo="comentario" id={c.id} />)}</li>)}</ul></section>}</article></Pagina>;
}
