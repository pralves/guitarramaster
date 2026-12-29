import Link from 'next/link';
import { reais } from '@gm/core';
import { exigirEquipe } from '@/lib/sessao';
export default async function Resumo() {
  const { db, perfil, admin } = await exigirEquipe();
  const conta = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const c = { count: 'exact' as const, head: true };
  let cursos = db.from('cursos').select('id', c); if (!admin) cursos = cursos.eq('professor_id', perfil.id);
  let perg = db.from('perguntas').select('id,aulas!inner(cursos!inner(professor_id))', c).is('resposta', null); if (!admin) perg = perg.eq('aulas.cursos.professor_id', perfil.id);
  const itens: [string, string | number, string][] = [['Cursos', await conta(cursos), '/painel/cursos'], ['Perguntas sem resposta', await conta(perg), '/painel/perguntas'], ['Aulas particulares a confirmar', await conta(db.from('particulares').select('id', c).eq('status', 'solicitada')), '/painel/particulares']];
  if (admin) {
    const mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
    const [a, d, at, u, p] = await Promise.all([conta(db.from('cursos').select('id', c).eq('status', 'em_aprovacao')), conta(db.from('comentarios').select('id', c).eq('denunciado', true)), conta(db.from('assinaturas').select('id', c).in('status', ['ativa', 'cancelada']).gt('valido_ate', new Date().toISOString())), conta(db.from('perfis').select('id', c)), db.from('pagamentos').select('valor_centavos').eq('status', 'approved').gte('pago_em', mes.toISOString())]);
    const fila = 'status.eq.pendente,denunciado.eq.true', outras = await Promise.all([conta(db.from('posts').select('id', c).or(fila)), conta(db.from('anuncios').select('id', c).or(fila)), conta(db.from('curriculos').select('user_id', c).or(fila)), conta(db.from('post_comentarios').select('id', c).eq('denunciado', true)), conta(db.from('mensagens').select('id', c).eq('denunciado', true))]), enviar = await conta(db.from('pedidos').select('id', c).eq('tipo', 'produto').eq('status', 'pago'));
    itens.push(['Esperando aprovação', outras.reduce((s, x) => s + x, a + d), '/painel/aprovacoes'], ['Pedidos da loja para enviar', enviar, '/painel/pedidos?situacao=pago'], ['Assinaturas com acesso', at, '/painel/vendas'], ['Assinaturas recebidas no mês, antes das taxas', reais((p.data ?? []).reduce((s, x) => s + x.valor_centavos, 0)), '/painel/vendas'], ['Pessoas cadastradas', u, '/painel/usuarios']);
  }
  return <><h1 className="h2">Painel</h1><dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{itens.map(([t, v, h]) => <Link key={t} href={h} className="cartao block hover:bg-white/10"><dt className="text-sm text-slate-300">{t}</dt><dd className="titulo mt-3 text-4xl">{v}</dd></Link>)}</dl></>;
}
