import Link from 'next/link';
import { FormPost } from '@/components/FormsComunidade';
import { Excluir, Situacao } from '@/components/Secoes';
import { exigirAdmin } from '@/lib/sessao';
import type { Post } from '@/lib/tipos';
export default async function GestaoComunidade() {
  const { db } = await exigirAdmin(), [{ data }, { data: ins }] = await Promise.all([db.from('posts').select('*').order('created_at', { ascending: false }).limit(100), db.from('instrumentos').select('nome').eq('ativo', true).order('ordem')]), ps = (data ?? []) as Post[], nomes = (ins ?? []).map((i) => i.nome as string);
  return <><h1 className="h2">Comunidade</h1><p className="mt-3 text-slate-300">Publicações dos associados, até 100 mais recentes. O que espera decisão está em <Link className="elo" href="/painel/aprovacoes">Aprovações</Link>.</p><div className="mt-8 space-y-3"><details className="cartao"><summary className="font-bold text-orange-300">Nova publicação</summary><div className="mt-6"><FormPost instrumentos={nomes} /></div></details>{ps.map((p) => <details key={p.id} className="cartao"><summary className="font-bold">{p.titulo}<span className="ml-3 text-sm font-normal text-slate-300">{p.autor_nome}</span><Situacao status={p.status} motivo={p.motivo} /></summary><div className="mt-6 space-y-6"><FormPost p={p} instrumentos={nomes} /><div className="flex gap-6"><Link className="elo text-xs" href={`/comunidade/${p.id}`}>Ver página</Link><Excluir tabela="posts" id={p.id} texto="Excluir publicação" /></div></div></details>)}</div></>;
}
