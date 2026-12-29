import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { reais } from '@gm/core';
import { Pagina } from '@/components/Estrutura';
import { Formulario } from '@/components/Forms';
import { Texto, Voltar } from '@/components/Secoes';
import { comprar } from '@/lib/acoes/comunidade';
import { dataHora } from '@/lib/formatos';
import { sessao } from '@/lib/sessao';
import type { Workshop } from '@/lib/tipos';
type P = { params: Promise<{ slug: string }> };
const buscar = async (slug: string) => { const { db, perfil } = await sessao(), { data } = await db.from('workshops').select('*').eq('slug', slug).maybeSingle(); return { db, perfil, w: data as Workshop | null }; };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { w } = await buscar((await params).slug); return w ? { title: w.titulo, description: w.resumo ?? undefined, openGraph: w.imagem_url ? { images: [w.imagem_url] } : undefined } : {}; }
export default async function PaginaWorkshop({ params }: P) {
  const { slug } = await params, { db, perfil, w } = await buscar(slug); if (!w) notFound();
  const [{ data: vagas }, { data: meu }] = await Promise.all([db.rpc('vagas_workshop', { p_id: w.id }), perfil ? db.from('pedidos').select('id').eq('workshop_id', w.id).eq('user_id', perfil.id).eq('status', 'pago').limit(1) : Promise.resolve({ data: [] })]);
  const passou = new Date(w.inicio) <= new Date();
  const dados = { '@context': 'https://schema.org', '@type': 'MusicEvent', name: w.titulo, startDate: w.inicio, endDate: w.fim ?? undefined, eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: { '@type': 'Place', name: w.local_nome, address: [w.endereco, w.cidade].filter(Boolean).join(', ') }, offers: { '@type': 'Offer', price: w.preco_centavos / 100, priceCurrency: 'BRL' } };
  return <Pagina><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, '\\u003c') }} /><Voltar href="/workshops">Workshops</Voltar>{!w.publicado && <p className="mt-4 rounded-xl border border-orange-300/40 bg-orange-400/10 px-4 py-3 text-sm">Prévia: ainda não publicado.</p>}
    <div className="mt-6 grid gap-10 lg:grid-cols-[1.4fr_0.6fr]"><div>{w.imagem_url && <img src={w.imagem_url} alt="" className="mb-8 w-full rounded-2xl" />}<h1 className="h2">{w.titulo}</h1>{w.resumo && <p className="mt-5 text-lg text-slate-200">{w.resumo}</p>}<Texto>{w.descricao}</Texto></div>
      <aside className="cartao self-start"><dl className="space-y-4 text-sm"><div><dt className="text-slate-400">Quando</dt><dd className="mt-1 font-semibold">{dataHora(w.inicio)}{w.fim ? ` até ${dataHora(w.fim)}` : ''}</dd></div><div><dt className="text-slate-400">Onde</dt><dd className="mt-1 font-semibold">{w.local_nome}</dd><dd>{[w.endereco, w.cidade].filter(Boolean).join(', ')}</dd></div></dl><p className="mt-6 text-4xl font-bold">{w.preco_centavos ? reais(w.preco_centavos) : 'Grátis'}</p>
        {passou ? <p className="mt-4 text-slate-300">Este workshop já aconteceu.</p> : meu?.length ? <p className="mt-4 font-semibold text-emerald-200">Sua inscrição está confirmada.</p> : Number(vagas) < 1 ? <p className="mt-4 font-semibold text-orange-300">Vagas esgotadas.</p> : <><p className="mt-2 text-sm text-slate-300">{Number(vagas)} {Number(vagas) === 1 ? 'vaga' : 'vagas'}</p>{perfil ? <Formulario acao={comprar} className="mt-5"><input type="hidden" name="tipo" value="workshop" /><input type="hidden" name="id" value={w.id} /><button className="btn w-full">Fazer inscrição</button></Formulario> : <Link className="btn mt-5 w-full" href={`/entrar?proximo=${encodeURIComponent(`/workshops/${slug}`)}`}>Entrar e se inscrever</Link>}</>}</aside></div></Pagina>;
}
