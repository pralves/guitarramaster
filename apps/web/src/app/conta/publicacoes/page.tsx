import { Dobra } from '@/components/Dobra';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Pagina } from '@/components/Estrutura';
import { FormPost } from '@/components/FormsComunidade';
import { Excluir, Situacao, Titulo } from '@/components/Secoes';
import { exigirLogin } from '@/lib/sessao';
import { PUBLICACAO_18, type Post } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Minhas publicações' };
export default async function Publicacoes() {
  const { db, perfil } = await exigirLogin(), [{ data }, { data: ins }, { data: posso }] = await Promise.all([db.from('posts').select('*').eq('user_id', perfil.id).order('created_at', { ascending: false }), db.from('instrumentos').select('nome').eq('ativo', true).order('ordem'), db.rpc('posso_interagir')]), posts = (data ?? []) as Post[], nomes = (ins ?? []).map((i) => i.nome as string);
  return <Pagina><Titulo titulo="Minhas publicações">Seus vídeos, áudios e textos na <Link className="elo" href="/comunidade">Comunidade</Link>. Tudo o que você inclui ou edita passa pela aprovação do administrador.</Titulo>
    {!posso ? <p className="cartao mt-8">{PUBLICACAO_18}</p> : <Dobra className="cartao mt-8" aberto={!posts.length}><summary className="font-bold text-orange-300">Nova publicação</summary><div className="mt-6"><FormPost instrumentos={nomes} /></div></Dobra>}
    <div className="mt-5 space-y-3">{posts.map((p) => <details key={p.id} className="cartao"><summary className="font-bold">{p.titulo}<Situacao status={p.status} motivo={p.motivo} /></summary><div className="mt-6 space-y-5"><FormPost p={p} instrumentos={nomes} /><div className="flex gap-6"><Link className="elo text-xs" href={`/comunidade/${p.id}`}>Ver página</Link><Excluir tabela="posts" id={p.id} texto="Excluir publicação" /></div></div></details>)}</div></Pagina>;
}
