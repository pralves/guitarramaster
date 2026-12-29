import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { data } from '@/lib/formatos';
import { supabaseServidor } from '@/lib/supabase/server';
import { NOME_TEMA, type ConteudoEditorial, type Tema } from '@/lib/tipos';
import { Pagina } from './Estrutura';
import { CartaoConteudo, Grade, Paginas, Texto, Titulo, Vazio, Voltar, YouTube } from './Secoes';
const POR_PAGINA = 12;
const SECAO = { blog: { base: '/videoblog', titulo: 'Videoblog', texto: 'Pílulas curtas de teoria musical, música e guitarra com Alexandre Valladão.', vazio: 'As primeiras pílulas chegam em breve.' }, entrevista: { base: '/entrevistas', titulo: 'Entrevistas', texto: 'Conversas com músicos convidados sobre carreira, estudo e som.', vazio: 'As primeiras entrevistas chegam em breve.' } };
export async function ListaEditorial({ tipo, tema, p }: { tipo: 'blog' | 'entrevista'; tema?: string; p: number }) {
  const s = SECAO[tipo], db = await supabaseServidor(), t = tema && tema in NOME_TEMA ? (tema as Tema) : undefined;
  let q = db.from('conteudos').select('*').eq('tipo', tipo).eq('publicado', true).lte('publicado_em', new Date().toISOString()).order('publicado_em', { ascending: false }).range((p - 1) * POR_PAGINA, p * POR_PAGINA); if (t) q = q.eq('tema', t);
  const { data: d, error } = await q; if (error) throw new Error(error.message);
  const itens = (d ?? []) as ConteudoEditorial[];
  return <Pagina><Titulo titulo={s.titulo}>{s.texto}</Titulo>
    {tipo === 'blog' && <nav aria-label="Temas" className="mt-6 flex flex-wrap gap-3">{[['', 'Todas'], ...Object.entries(NOME_TEMA)].map(([v, n]) => <Link key={v} href={v ? `/videoblog?tema=${v}` : '/videoblog'} aria-current={(t ?? '') === v ? 'page' : undefined} className={`selo py-2 ${(t ?? '') === v ? 'border-orange-400 text-orange-300' : 'hover:border-orange-300'}`}>{n}</Link>)}</nav>}
    {itens.length ? <Grade>{itens.slice(0, POR_PAGINA).map((c) => <CartaoConteudo key={c.id} c={c} />)}</Grade> : <Vazio>{s.vazio} Enquanto isso, conheça o <Link className="elo" href="/cursos/minicurso">minicurso grátis</Link>.</Vazio>}
    <Paginas p={p} mais={itens.length > POR_PAGINA} query={{ tema: t }} base={s.base} /></Pagina>;
}
const buscar = async (tipo: string, slug: string) => { const { data: d } = await (await supabaseServidor()).from('conteudos').select('*').eq('tipo', tipo).eq('slug', slug).maybeSingle(); return d as ConteudoEditorial | null; };
export async function metaEditorial(tipo: 'blog' | 'entrevista', slug: string): Promise<Metadata> { const c = await buscar(tipo, slug); return c ? { title: c.titulo, description: c.resumo ?? undefined, openGraph: c.imagem_url ? { images: [c.imagem_url] } : undefined } : {}; }
export async function PaginaEditorial({ tipo, slug }: { tipo: 'blog' | 'entrevista'; slug: string }) {
  const c = await buscar(tipo, slug); if (!c) notFound();
  return <Pagina><Voltar href={SECAO[tipo].base}>{SECAO[tipo].titulo}</Voltar>
    {!c.publicado && <p className="mt-4 rounded-xl border border-orange-300/40 bg-orange-400/10 px-4 py-3 text-sm">Prévia: ainda não publicado.</p>}
    <article className="mt-4 max-w-4xl"><p className="text-sm font-semibold text-orange-300">{tipo === 'blog' ? NOME_TEMA[c.tema!] : c.convidado_nome}</p><h1 className="titulo mt-3 text-4xl md:text-6xl">{c.titulo}</h1><p className="mt-4 text-sm text-slate-400">{data(c.publicado_em)}</p>{c.resumo && <p className="mt-5 text-lg text-slate-200">{c.resumo}</p>}
      <div className="mt-8">{c.youtube_id ? <YouTube id={c.youtube_id} titulo={c.titulo} /> : c.imagem_url && <img src={c.imagem_url} alt="" className="w-full rounded-2xl" />}</div>
      <Texto>{c.corpo}</Texto>
      {tipo === 'entrevista' && (c.convidado_bio || c.convidado_link) && <aside className="cartao mt-10"><h2 className="text-lg font-bold">{c.convidado_nome}</h2>{c.convidado_bio && <p className="mt-2 whitespace-pre-line text-slate-300">{c.convidado_bio}</p>}{c.convidado_link && <p className="mt-3"><a className="elo" href={c.convidado_link} target="_blank" rel="noreferrer">Conheça o trabalho</a></p>}</aside>}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-claro p-6 text-slate-950"><p className="text-lg font-bold">Quer tocar com o seu próprio estilo?</p><Link href="/cursos/minicurso" className="btn">Fazer o minicurso grátis</Link></div></article></Pagina>;
}
