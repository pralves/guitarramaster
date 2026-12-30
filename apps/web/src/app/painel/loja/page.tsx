import Link from 'next/link';
import { reais } from '@gm/core';
import { Dobra } from '@/components/Dobra';
import { FormProduto } from '@/components/FormProduto';
import { Apagar } from '@/components/GestaoConteudo';
import { Cabeca, Estado, Linha } from '@/components/Painel';
import { exigirAdmin } from '@/lib/sessao';
import type { Produto } from '@/lib/tipos';
export default async function GestaoLoja({ searchParams }: { searchParams: Promise<{ novo?: string; q?: string; tipo?: string }> }) {
  const { db } = await exigirAdmin(), s = await searchParams, { data } = await db.from('produtos').select('*').order('ordem').order('titulo'), todos = (data ?? []) as Produto[], q = (s.q ?? '').toLowerCase(), ps = todos.filter((p) => (!q || `${p.titulo} ${p.categoria}`.toLowerCase().includes(q)) && (!s.tipo || p.tipo === s.tipo));
  return <><Cabeca titulo="Produtos" acao={<><Link className="btn2 mini" href="/painel/vitrine">Arrumar vitrine</Link><Link className="btn2 mini" href="/loja">Ver loja</Link></>}>Produtos próprios e links de afiliado do Mercado Livre. São {todos.filter((p) => p.ativo).length} à mostra e {todos.filter((p) => !p.ativo).length} desligados.</Cabeca>
    <div className="mt-8"><Dobra key={s.novo ?? ''} className="cartao" aberto={!!s.novo}><summary className="font-bold text-orange-300">Novo produto</summary><div className="mt-6"><FormProduto /></div></Dobra></div>
    <form className="mt-6 flex flex-wrap items-end gap-4"><label className="rotulo">Buscar<input className="campo py-2.5 text-sm" name="q" defaultValue={s.q} /></label><label className="rotulo">Quem vende<select className="campo py-2.5 text-sm" name="tipo" defaultValue={s.tipo ?? ''}><option value="">Todos</option><option value="proprio">Guitarra Master</option><option value="afiliado">Mercado Livre</option></select></label><button className="btn2 mini mb-0.5">Filtrar</button></form>
    <div className="mt-6 space-y-3">{ps.map((p) => <Linha key={p.id} img={p.imagem_url} motivo={p.isbn ? 'livro' : 'palheta'} titulo={p.titulo} info={p.tipo === 'proprio' ? `${p.categoria}. ${p.preco_centavos ? reais(p.preco_centavos) : 'Sem preço'}, ${p.estoque} em estoque` : `${p.categoria}. Afiliado do Mercado Livre`} estado={<span className="flex gap-2">{p.tipo === 'proprio' && p.ativo && p.estoque < 1 && <Estado tom="alerta">Esgotado</Estado>}<Estado tom={p.ativo ? 'ok' : 'neutro'}>{p.ativo ? 'À mostra' : 'Desligado'}</Estado></span>}><FormProduto p={p} /><div className="flex gap-6"><Link className="elo text-xs" href={`/loja/${p.slug}`}>Ver página</Link><Apagar tabela="produtos" id={p.id} texto="Excluir produto" /></div></Linha>)}{!ps.length && <p className="text-slate-300">Nenhum produto encontrado.</p>}</div></>;
}
