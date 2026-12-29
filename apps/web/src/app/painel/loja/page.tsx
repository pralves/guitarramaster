import Link from 'next/link';
import { FormProduto } from '@/components/FormProduto';
import { Apagar } from '@/components/GestaoConteudo';
import { exigirAdmin } from '@/lib/sessao';
import type { Produto } from '@/lib/tipos';
export default async function GestaoLoja() {
  const { db } = await exigirAdmin(), { data } = await db.from('produtos').select('*').order('ordem').order('titulo'), ps = (data ?? []) as Produto[];
  return <><h1 className="h2">Loja</h1><p className="mt-3 text-slate-300">Produtos próprios e links de afiliado do Mercado Livre. As vendas próprias aparecem em <Link className="elo" href="/painel/pedidos">Pedidos</Link>.</p><div className="mt-8 space-y-3"><details className="cartao"><summary className="font-bold text-orange-300">Novo produto</summary><div className="mt-6"><FormProduto /></div></details>{ps.map((p) => <details key={p.id} className="cartao"><summary className="font-bold">{p.titulo}<span className="ml-3 text-sm font-normal text-slate-400">{p.tipo === 'proprio' ? `Próprio, ${p.estoque} em estoque` : 'Afiliado'}{p.ativo ? '' : ', desligado'}</span></summary><div className="mt-6 space-y-6"><FormProduto p={p} /><div className="flex gap-6"><Link className="elo text-xs" href={`/loja/${p.slug}`}>Ver página</Link><Apagar tabela="produtos" id={p.id} texto="Excluir produto" /></div></div></details>)}</div></>;
}
