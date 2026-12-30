import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { data } from '@/lib/formatos';
import { supabaseServidor } from '@/lib/supabase/server';
import { NOME_TEMA, type ConteudoEditorial, type Tema } from '@/lib/tipos';
import { Pagina } from './Estrutura';
import { EMPRESA } from '@/lib/config';
import { Arte, type Motivo } from './Arte';
import { Avisar } from './Avisar';
import { Chamada, Convite, Faixa, Heroi } from './Blocos';
import { Depoimentos } from './Depoimentos';
import { BracoInterativo, Metronomo } from './Estudo';
import { CartaoConteudo, Grade, Paginas, Texto, Voltar, YouTube } from './Secoes';
const POR_PAGINA = 12;
const SECAO = {
  blog: { base: '/videoblog', titulo: 'Videoblog', cab: <>Uma ideia por vez, <span className="text-orange-400">em poucos minutos</span></>, texto: 'Pílulas de teoria musical, música e guitarra com Alexandre Valladão. Para assistir no intervalo e aplicar no mesmo dia.', motivo: 'pilula' as const },
  entrevista: { base: '/entrevistas', titulo: 'Entrevistas', cab: <>Conversas com <span className="text-orange-400">quem vive de música</span></>, texto: 'Músicos convidados falam de estudo, palco, estúdio e das escolhas que formaram o som de cada um.', motivo: 'microfone' as const } };
const TEMAS: Record<Tema, [string, string, Motivo]> = { teoria: ['Teoria musical', 'Intervalos, cifras, graus e campo harmônico, sempre com o instrumento na mão.', 'livro'], musica: ['Música', 'Forma, ritmo, repertório e o que ouvir para tocar melhor.', 'ondas'], guitarra: ['Guitarra', 'Escalas, técnica, timbre e frases para usar hoje.', 'braco'] };
export async function ListaEditorial({ tipo, tema, p }: { tipo: 'blog' | 'entrevista'; tema?: string; p: number }) {
  const s = SECAO[tipo], db = await supabaseServidor(), t = tema && tema in NOME_TEMA ? (tema as Tema) : undefined, blog = tipo === 'blog';
  let q = db.from('conteudos').select('*').eq('tipo', tipo).eq('publicado', true).lte('publicado_em', new Date().toISOString()).order('publicado_em', { ascending: false }).range((p - 1) * POR_PAGINA, p * POR_PAGINA); if (t) q = q.eq('tema', t);
  const { data: d, error } = await q; if (error) throw new Error(error.message);
  const itens = (d ?? []) as ConteudoEditorial[], capa = p === 1 && !t && itens.length > 2 ? itens[0] : undefined, resto = itens.slice(capa ? 1 : 0, POR_PAGINA);
  return <main><Heroi titulo={s.cab} motivo={s.motivo} acoes={<><a className="btn" href="#lista">{blog ? 'Ver as pílulas' : 'Ver as entrevistas'}</a><Link className="btn2" href="/cursos/minicurso">Minicurso grátis</Link></>}>{s.texto}</Heroi>
    <Faixa id="lista" titulo={t ? NOME_TEMA[t] : blog ? 'Pílulas recentes' : 'Entrevistas recentes'} acao={blog && <nav aria-label="Temas" className="flex flex-wrap gap-3">{[['', 'Todas'], ...Object.entries(NOME_TEMA)].map(([v, n]) => <Link key={v} href={v ? `/videoblog?tema=${v}#lista` : '/videoblog#lista'} aria-current={(t ?? '') === v ? 'page' : undefined} className={`selo py-2 ${(t ?? '') === v ? 'border-orange-400 text-orange-300' : 'hover:border-orange-300'}`}>{n}</Link>)}</nav>}>
      {capa && <Link href={`${s.base}/${capa.slug}`} className="group mt-8 grid overflow-hidden rounded-[2rem] border border-white/10 bg-white/5 lg:grid-cols-2">{capa.imagem_url || capa.youtube_id ? <img src={capa.imagem_url ?? `https://i.ytimg.com/vi/${capa.youtube_id}/hqdefault.jpg`} alt="" className="aspect-video h-full w-full object-cover" /> : <Arte motivo={s.motivo} semente={capa.slug} className="aspect-video h-full w-full" />}<div className="self-center p-6 md:p-10"><p className="font-semibold text-orange-300">{blog ? NOME_TEMA[capa.tema!] : capa.convidado_nome}</p><h3 className="titulo mt-3 text-4xl group-hover:text-orange-300 md:text-5xl">{capa.titulo}</h3><p className="mt-4 text-lg leading-relaxed text-slate-300">{capa.resumo}</p></div></Link>}
      {itens.length ? <Grade>{resto.map((c) => <CartaoConteudo key={c.id} c={c} />)}</Grade> : <Convite motivo={s.motivo} titulo={blog ? 'As primeiras pílulas chegam em breve' : 'As primeiras entrevistas chegam em breve'} acao={<Avisar />}>{blog ? 'Enquanto isso, o minicurso grátis já traz quatro aulas com o mesmo professor.' : 'Enquanto isso, ouça o que Frejat, Fernando Magalhães e Otávio Rocha dizem do professor, logo abaixo.'}</Convite>}
      <Paginas p={p} mais={itens.length > POR_PAGINA} query={{ tema: t }} base={s.base} /></Faixa>
    {blog ? <><Faixa clara titulo="Três temas, um objetivo"><div className="mt-10 grid gap-8 md:grid-cols-3">{(Object.entries(TEMAS) as [Tema, [string, string, Motivo]][]).map(([v, [n, x, m]]) => <Link key={v} href={`/videoblog?tema=${v}#lista`} className="group"><Arte motivo={m} semente={`tema-${v}`} className="aspect-[16/9] w-full rounded-2xl" /><h3 className="titulo mt-5 text-3xl group-hover:text-orange-800">{n}</h3><p className="mt-2 leading-relaxed text-slate-700">{x}</p></Link>)}</div></Faixa><Faixa titulo="Pratique o que viu" texto="Um braço de guitarra e um metrônomo para usar aqui mesmo."><BracoInterativo /><div className="mt-8 max-w-md"><Metronomo /></div></Faixa></>
      : <><Faixa clara titulo="Eles já falaram do professor" texto="Antes de virarem convidados, estes músicos contaram como foi estudar com Alexandre Valladão."><Depoimentos n={3} /></Faixa><Faixa titulo="Quem você quer ouvir?" texto={<>Sugira um convidado pelo e-mail <a className="elo" href={`mailto:${EMPRESA.email}?subject=${encodeURIComponent('Sugestão de entrevista')}`}>{EMPRESA.email}</a>. Diga o nome do músico e o que gostaria de perguntar.</>} /></>}
    <Chamada titulo="Quer tocar com o seu próprio estilo?" texto="Quatro aulas grátis para começar hoje." href="/cursos/minicurso" botao="Fazer o minicurso" /></main>;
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
