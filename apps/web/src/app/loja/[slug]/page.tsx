import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { reais } from '@gm/core';
import { Pagina } from '@/components/Estrutura';
import { Formulario } from '@/components/Forms';
import { Texto, Voltar } from '@/components/Secoes';
import { comprar } from '@/lib/acoes/comunidade';
import { ESTADOS } from '@/lib/formatos';
import { sessao } from '@/lib/sessao';
import type { Produto } from '@/lib/tipos';
type P = { params: Promise<{ slug: string }> };
const buscar = async (slug: string) => { const { db, perfil } = await sessao(), { data } = await db.from('produtos').select('*').eq('slug', slug).maybeSingle(); return { p: data as Produto | null, perfil }; };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { p } = await buscar((await params).slug); return p ? { title: p.titulo, description: p.resumo ?? undefined, openGraph: p.imagem_url ? { images: [p.imagem_url] } : undefined } : {}; }
export default async function PaginaProduto({ params }: P) {
  const { slug } = await params, { p, perfil } = await buscar(slug); if (!p) notFound();
  const c = (n: string, r: string, o: Record<string, string | number | boolean> = {}) => <label className="rotulo" key={n}>{r}<input className="campo" name={n} required maxLength={160} {...o} /></label>;
  return <Pagina><Voltar href="/loja">Loja</Voltar>{!p.ativo && <p className="mt-4 rounded-xl border border-orange-300/40 bg-orange-400/10 px-4 py-3 text-sm">Prévia: este produto está desligado.</p>}
    <div className={p.imagem_url ? 'mt-6 grid gap-10 lg:grid-cols-2' : 'mt-6 max-w-2xl'}>{p.imagem_url && <div><img src={p.imagem_url} alt={p.titulo} className="w-full rounded-2xl bg-white object-contain" /></div>}
      <div><p className="text-sm font-semibold text-orange-300">{p.categoria}</p><h1 className="titulo mt-3 text-4xl md:text-5xl">{p.titulo}</h1>{p.resumo && <p className="mt-4 text-lg text-slate-200">{p.resumo}</p>}
        {p.tipo === 'afiliado' ? <div className="mt-8"><a href={p.link_afiliado!} target="_blank" rel="sponsored noopener noreferrer" className="btn">Comprar no Mercado Livre</a><p className="mt-4 text-sm text-slate-400">Publicidade: link de afiliado. A venda e a entrega são do Mercado Livre, e o Guitarra Master pode receber comissão, sem custo para você.</p></div>
          : <><p className="mt-8 text-4xl font-bold">{p.preco_centavos ? reais(p.preco_centavos) : 'Preço a definir'}</p>{p.frete_centavos != null && <p className="mt-2 text-sm text-slate-300">{p.frete_centavos ? `Frete de ${reais(p.frete_centavos)} para todo o Brasil` : 'Frete grátis para todo o Brasil'}{p.prazo_dias ? `, entrega em até ${p.prazo_dias} dias` : ''}.</p>}
            {!p.ativo ? null : p.estoque < 1 ? <p className="mt-6 font-semibold text-orange-300">Esgotado no momento.</p> : !perfil ? <Link className="btn mt-6" href={`/entrar?proximo=${encodeURIComponent(`/loja/${slug}`)}`}>Entrar e comprar</Link>
              : <details className="cartao mt-6"><summary className="font-bold text-orange-300">Comprar</summary><Formulario acao={comprar} className="mt-5 grid gap-4 sm:grid-cols-2"><input type="hidden" name="tipo" value="produto" /><input type="hidden" name="id" value={p.id} />
                {c('quantidade', 'Quantidade', { type: 'number', min: 1, max: Math.min(10, p.estoque), defaultValue: 1 })}{c('nome', 'Quem recebe', { defaultValue: perfil.nome, autoComplete: 'name' })}{c('telefone', 'Telefone', { type: 'tel', defaultValue: perfil.telefone ?? '', autoComplete: 'tel' })}{c('cep', 'CEP', { inputMode: 'numeric', pattern: '\\d{5}-?\\d{3}', title: 'CEP com 8 números', autoComplete: 'postal-code' })}{c('rua', 'Rua', { autoComplete: 'address-line1' })}{c('numero', 'Número')}{c('complemento', 'Complemento (opcional)', { required: false })}{c('bairro', 'Bairro')}{c('cidade', 'Cidade', { autoComplete: 'address-level2' })}
                <label className="rotulo">Estado<select className="campo" name="uf" required defaultValue={perfil.estado ?? ''}><option value="">Escolha</option>{ESTADOS.map((e) => <option key={e}>{e}</option>)}</select></label><div className="sm:col-span-2"><button className="btn">Ir para o pagamento</button><p className="dica">Pagamento pelo Mercado Pago. Devolução em até 7 dias depois de receber.</p></div></Formulario></details>}</>}
        <Texto>{p.descricao}</Texto>{p.isbn && <p className="mt-4 text-sm text-slate-400">ISBN {p.isbn}</p>}</div></div></Pagina>;
}
