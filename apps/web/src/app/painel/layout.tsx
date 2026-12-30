import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { MenuPainel } from '@/components/Menu';
import { exigirEquipe } from '@/lib/sessao';
export const metadata: Metadata = { title: 'Administração', robots: { index: false } };
export default async function LayoutPainel({ children }: { children: ReactNode }) {
  const { db, perfil, admin } = await exigirEquipe(), c = { count: 'exact' as const, head: true }, n = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0, fila = 'status.eq.pendente,denunciado.eq.true';
  let pq = db.from('perguntas').select('id,aulas!inner(cursos!inner(professor_id))', c).is('resposta', null); if (!admin) pq = pq.eq('aulas.cursos.professor_id', perfil.id);
  const [perg, part] = await Promise.all([n(pq), n(db.from('particulares').select('id', c).eq('status', 'solicitada'))]);
  const [apr, env] = admin ? await Promise.all([Promise.all([n(db.from('cursos').select('id', c).eq('status', 'em_aprovacao')), n(db.from('comentarios').select('id', c).eq('denunciado', true)), n(db.from('posts').select('id', c).or(fila)), n(db.from('anuncios').select('id', c).or(fila)), n(db.from('curriculos').select('user_id', c).or(fila)), n(db.from('post_comentarios').select('id', c).eq('denunciado', true)), n(db.from('mensagens').select('id', c).eq('denunciado', true))]).then((x) => x.reduce((s, v) => s + v, 0)), n(db.from('pedidos').select('id', c).eq('tipo', 'produto').eq('status', 'pago'))]) : [0, 0];
  const i = (h: string, t: string, k?: number) => ({ h: `/painel${h}`, t, n: k });
  const grupos = [{ nome: 'Dia a dia', itens: [i('', 'Visão geral'), i('/agenda', 'Agenda'), ...(admin ? [i('/aprovacoes', 'Aprovações', apr)] : [])] }, { nome: 'Ensino', itens: [i('/cursos', 'Cursos e aulas'), i('/particulares', 'Aulas particulares', part), ...(admin ? [i('/workshops', 'Workshops')] : []), i('/perguntas', 'Perguntas dos alunos', perg)] },
    ...(admin ? [{ nome: 'Conteúdo', itens: [i('/videoblog', 'Videoblog'), i('/entrevistas', 'Entrevistas'), i('/banners', 'Banners da página inicial')] }, { nome: 'Comunidade', itens: [i('/comunidade', 'Publicações'), i('/bandas', 'Bandas e músicos')] }, { nome: 'Loja', itens: [i('/loja', 'Produtos'), i('/vitrine', 'Vitrine'), i('/pedidos', 'Vendas e pedidos', env)] }, { nome: 'Gestão', itens: [i('/financeiro', 'Financeiro'), i('/vendas', 'Assinaturas'), i('/usuarios', 'Usuários'), i('/catalogo', 'Instrumentos e trilhas')] }] : [])];
  return <div className="border-t border-white/10 bg-fundo"><div className="mx-auto grid max-w-[96rem] gap-8 px-6 py-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12 xl:px-12"><MenuPainel grupos={grupos} /><main className="min-w-0 pb-10">{children}</main></div></div>;
}
