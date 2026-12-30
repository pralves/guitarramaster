import { reais } from '@gm/core';
import { Cabeca, Estado } from '@/components/Painel';
import { data } from '@/lib/formatos';
import { exigirAdmin } from '@/lib/sessao';
import { nomeAssinatura, type Assinatura } from '@/lib/tipos';
const SIT = { pendente: 'Não concluída', ativa: 'Ativa', suspensa: 'Suspensa', cancelada: 'Cancelada' };
type L = Assinatura & { perfis: { nome: string; email: string }; cursos: { titulo: string } | null; trilhas: { nome: string } | null; pagamentos: { status: string; valor_centavos: number }[] };
export default async function Vendas() {
  const { db } = await exigirAdmin(), { data: d } = await db.from('assinaturas').select('*,perfis(nome,email),cursos(titulo),trilhas(nome),pagamentos(status,valor_centavos)').order('created_at', { ascending: false }).limit(200), l = (d ?? []) as L[];
  return <><Cabeca titulo="Assinaturas">Cursos por mês, planos anuais e plano mensal de particulares. As 200 mais recentes, com valores antes das taxas.</Cabeca>{l.length ? <div className="mt-8 overflow-x-auto"><table className="w-full min-w-[50rem] text-left text-sm"><thead className="text-slate-400"><tr>{['Aluno', 'Assinatura', 'Valor', 'Situação', 'Acesso até', 'Total pago'].map((t) => <th key={t} className="py-3 pr-4">{t}</th>)}</tr></thead><tbody className="divide-y divide-white/10 border-y border-white/10">{l.map((a) => <tr key={a.id}><td className="py-3 pr-4"><b>{a.perfis.nome}</b><br /><span className="text-slate-400">{a.perfis.email}</span></td><td className="pr-4">{nomeAssinatura(a)}</td><td className="whitespace-nowrap pr-4">{reais(a.valor_centavos)} {a.periodicidade === 'anual' ? 'por ano' : 'por mês'}</td><td className="pr-4"><Estado tom={a.status === 'ativa' ? 'ok' : a.status === 'suspensa' ? 'alerta' : 'neutro'}>{SIT[a.status]}</Estado></td><td className="pr-4">{a.valido_ate ? data(a.valido_ate) : ''}</td><td>{reais(a.pagamentos.filter((p) => p.status === 'approved').reduce((s, p) => s + p.valor_centavos, 0))}</td></tr>)}</tbody></table></div> : <p className="mt-8 text-slate-300">Nenhuma assinatura até agora.</p>}</>;
}
