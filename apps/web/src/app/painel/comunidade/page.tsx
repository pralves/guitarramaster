import Link from 'next/link';
import { FormPost } from '@/components/FormsComunidade';
import { Cabeca, Estado, Linha } from '@/components/Painel';
import { Excluir } from '@/components/Secoes';
import { exigirAdmin } from '@/lib/sessao';
import { data } from '@/lib/formatos';
import { NOME_MODERACAO, NOME_POST, type Post } from '@/lib/tipos';
export default async function GestaoComunidade() {
  const { db } = await exigirAdmin(), [{ data: d }, { data: ins }] = await Promise.all([db.from('posts').select('*').order('created_at', { ascending: false }).limit(100), db.from('instrumentos').select('nome').eq('ativo', true).order('ordem')]), ps = (d ?? []) as Post[], nomes = (ins ?? []).map((i) => i.nome as string);
  return <><Cabeca titulo="Publicações da comunidade" acao={<><Link className="btn mini" href="/painel/aprovacoes">Aprovações</Link><Link className="btn2 mini" href="/comunidade">Ver no site</Link></>}>Publicações dos associados, até 100 mais recentes. O que espera decisão está em <Link className="elo" href="/painel/aprovacoes">Aprovações</Link>.</Cabeca><div className="mt-8 space-y-3"><details className="cartao"><summary className="font-bold text-orange-300">Nova publicação</summary><div className="mt-6"><FormPost instrumentos={nomes} /></div></details>{ps.map((p) => <Linha key={p.id} motivo={p.tipo === 'audio' ? 'ondas' : p.tipo === 'texto' ? 'livro' : 'pilula'} img={p.youtube_id ? `https://i.ytimg.com/vi/${p.youtube_id}/default.jpg` : null} titulo={p.titulo} info={`${NOME_POST[p.tipo]} de ${p.autor_nome}, ${data(p.created_at)}. ${p.curtidas} ${p.curtidas === 1 ? 'curtida' : 'curtidas'}`} estado={<Estado tom={p.status === 'aprovado' ? 'ok' : p.status === 'pendente' ? 'alerta' : 'neutro'}>{NOME_MODERACAO[p.status]}</Estado>}><FormPost p={p} instrumentos={nomes} /><div className="flex gap-6"><Link className="elo text-xs" href={`/comunidade/${p.id}`}>Ver página</Link><Excluir tabela="posts" id={p.id} texto="Excluir publicação" /></div></Linha>)}</div></>;
}
