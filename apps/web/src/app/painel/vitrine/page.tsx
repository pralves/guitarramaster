import Link from 'next/link';
import { Arte } from '@/components/Arte';
import { Cabeca, Estado } from '@/components/Painel';
import { mudarVitrine } from '@/lib/acoes/secoes';
import { exigirAdmin } from '@/lib/sessao';
import type { Produto } from '@/lib/tipos';
export default async function Vitrine() {
  const { db } = await exigirAdmin(), { data } = await db.from('produtos').select('*').eq('ativo', true).order('ordem').order('titulo'), ps = (data ?? []) as Produto[], dest = ps.filter((p) => p.destaque).length;
  const B = ({ id, acao, children, rotulo, off }: { id: number; acao: string; children: string; rotulo: string; off?: boolean }) => <form action={mudarVitrine}><input type="hidden" name="id" value={id} /><input type="hidden" name="acao" value={acao} /><button className="btn2 mini" aria-label={rotulo} disabled={off}>{children}</button></form>;
  return <><Cabeca titulo="Vitrine" acao={<Link className="btn2 mini" href="/loja">Ver loja</Link>}>A ordem daqui é a ordem da loja. Os destaques, até 4, abrem a página e aparecem primeiro na página inicial. {dest} de 4 em uso.</Cabeca>
    {ps.length ? <ol className="mt-8 space-y-3">{ps.map((p, i) => <li key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-3 pr-5"><span className="titulo w-8 text-center text-2xl text-slate-400">{i + 1}</span>{p.imagem_url ? <img src={p.imagem_url} alt="" className="h-14 w-20 rounded-lg bg-white object-cover" /> : <Arte motivo={p.isbn ? 'livro' : 'palheta'} semente={p.titulo} className="h-14 w-20 rounded-lg" />}<span className="min-w-40 flex-1"><b className="block">{p.titulo}</b><span className="text-sm text-slate-300">{p.categoria}</span></span>{p.destaque && <Estado tom="ok">Destaque</Estado>}<div className="flex flex-wrap gap-2"><B id={p.id} acao="subir" rotulo={`Subir ${p.titulo}`} off={i === 0}>Subir</B><B id={p.id} acao="descer" rotulo={`Descer ${p.titulo}`} off={i === ps.length - 1}>Descer</B><B id={p.id} acao="destaque" rotulo={`${p.destaque ? 'Tirar destaque de' : 'Destacar'} ${p.titulo}`} off={!p.destaque && dest >= 4}>{p.destaque ? 'Tirar destaque' : 'Destacar'}</B></div></li>)}</ol> : <p className="mt-8 text-slate-300">Nenhum produto à mostra. Ligue um em <Link className="elo" href="/painel/loja">Produtos</Link>.</p>}</>;
}
