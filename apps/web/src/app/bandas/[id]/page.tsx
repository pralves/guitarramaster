import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { reais } from '@gm/core';
import { Contato } from '@/components/Contato';
import { Pagina } from '@/components/Estrutura';
import { Denunciar, Situacao, Voltar } from '@/components/Secoes';
import { data } from '@/lib/formatos';
import { sessao } from '@/lib/sessao';
import { NOME_ANUNCIO, type Anuncio, type Cache } from '@/lib/tipos';
type P = { params: Promise<{ id: string }> };
const buscar = async (id: string) => { const { db, perfil } = await sessao(), { data: d } = await db.from('anuncios').select('*,tabela_cache(*)').eq('id', Number(id) || 0).maybeSingle(); return { db, perfil, a: d as (Anuncio & { tabela_cache: Cache | null }) | null }; };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { a } = await buscar((await params).id); return a ? { title: a.titulo, description: a.descricao.slice(0, 160) } : {}; }
export default async function PaginaAnuncio({ params }: P) {
  const { id } = await params, { db, perfil, a } = await buscar(id); if (!a) notFound();
  const { data: cv } = await db.from('curriculos').select('slug').eq('user_id', a.user_id).eq('status', 'aprovado').maybeSingle();
  return <Pagina><Voltar href="/bandas">Bandas e músicos</Voltar><div className="mt-4 grid gap-10 lg:grid-cols-[1.4fr_0.6fr]"><article><p className="text-sm font-semibold text-orange-300">{NOME_ANUNCIO[a.tipo]}</p><h1 className="titulo mt-3 text-4xl md:text-5xl">{a.titulo}</h1>{(a.status !== 'aprovado' || !a.ativo) && <p className="mt-3"><Situacao status={a.status} motivo={a.motivo} pausado={!a.ativo} /></p>}<p className="mt-4 text-sm text-slate-400">{cv ? <Link className="elo" href={`/musicos/${cv.slug}`}>{a.autor_nome}</Link> : a.autor_nome}, {data(a.created_at)}</p><p className="mt-6 whitespace-pre-line leading-relaxed text-slate-200">{a.descricao}</p>
      <dl className="mt-8 grid gap-5 text-sm sm:grid-cols-2">{([['Local', `${a.cidade}/${a.estado}`], ['Interesse', a.interesse === 'amador' ? 'Amador, sem cachê' : 'Profissional'], ['Instrumentos', a.instrumentos.join(', ')], ['Estilos', a.estilos.join(', ')], ['Serviço', a.tabela_cache?.servico], ['Cachê por músico', a.valor_centavos && `${reais(a.valor_centavos)}. Mínimo da tabela: ${a.tabela_cache ? `${reais(a.tabela_cache.minimo_centavos)} (${a.tabela_cache.fonte})` : ''}`], ['Músicos', a.musicos]] as [string, string | number | null | undefined][]).filter(([, v]) => v).map(([t, v]) => <div key={t}><dt className="text-slate-400">{t}</dt><dd className="mt-1 font-semibold">{v}</dd></div>)}</dl></article>
    <aside className="space-y-5"><Contato para={a.user_id} nome={a.autor_nome} anuncio={a.id} volta={`/bandas/${a.id}`} disponivel={a.status === 'aprovado' && a.ativo} />{perfil && perfil.id !== a.user_id && <Denunciar tipo="anuncio" id={a.id} />}</aside></div></Pagina>;
}
