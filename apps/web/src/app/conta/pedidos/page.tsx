import type { Metadata } from 'next';
import Link from 'next/link';
import { reais } from '@gm/core';
import { Pagina } from '@/components/Estrutura';
import { Formulario } from '@/components/Forms';
import { Titulo } from '@/components/Secoes';
import { pagarPedido } from '@/lib/acoes/comunidade';
import { EMPRESA } from '@/lib/config';
import { data, dataHora } from '@/lib/formatos';
import { exigirLogin } from '@/lib/sessao';
import { NOME_PEDIDO, type Pedido, type Workshop } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Pedidos' };
export default async function Pedidos({ searchParams }: { searchParams: Promise<{ situacao?: string }> }) {
  const { db, perfil } = await exigirLogin(), { situacao } = await searchParams, { data: d } = await db.from('pedidos').select('*,workshops(slug,inicio,local_nome,endereco,cidade)').eq('user_id', perfil.id).order('created_at', { ascending: false }).limit(50), ps = (d ?? []) as (Pedido & { workshops: Workshop | null })[];
  return <Pagina><Titulo titulo="Pedidos">Compras da loja, inscrições em workshops e aulas particulares.</Titulo>
    {situacao === 'ok' && <p className="mt-6 rounded-xl border border-emerald-300/40 bg-emerald-500/10 px-4 py-3 text-sm">Recebemos seu pedido. A situação muda para Pago assim que o Mercado Pago confirmar, o que costuma levar poucos minutos.</p>}{situacao === 'falhou' && <p className="mt-6 rounded-xl border border-red-300/40 bg-red-500/10 px-4 py-3 text-sm">O pagamento não foi concluído. Você pode tentar de novo abaixo.</p>}
    {ps.length ? <ul className="mt-8 space-y-4">{ps.map((p) => { const aberto = p.status === 'pendente' && Date.now() - new Date(p.created_at).getTime() < 55 * 60e3; return <li key={p.id} className="cartao flex flex-wrap items-center justify-between gap-5"><div><p className="font-bold">{p.titulo}{p.quantidade > 1 ? ` (${p.quantidade} unidades)` : ''}</p><p className="mt-1 text-sm text-slate-300">{p.status === 'pendente' && !aberto ? 'Prazo de pagamento encerrado' : NOME_PEDIDO[p.status]}, {reais(p.valor_centavos + p.frete_centavos)}{p.frete_centavos ? ' com frete' : ''}. {data(p.created_at)}</p>{p.rastreio && <p className="mt-1 text-sm">Rastreio: {p.rastreio}</p>}{p.workshops && p.status === 'pago' && <p className="mt-1 text-sm">{dataHora(p.workshops.inicio)}, {[p.workshops.local_nome, p.workshops.endereco, p.workshops.cidade].filter(Boolean).join(', ')}</p>}</div>{aberto && <Formulario acao={pagarPedido}><input type="hidden" name="id" value={p.id} /><button className="btn mini">Pagar</button></Formulario>}</li>; })}</ul> : <p className="cartao mt-8 text-slate-300">Você ainda não fez pedidos. Conheça a <Link className="elo" href="/loja">loja</Link>.</p>}
    <p className="mt-6 text-sm text-slate-400">Reembolso de compras on-line em até 7 dias: escreva para {EMPRESA.email}.</p></Pagina>;
}
