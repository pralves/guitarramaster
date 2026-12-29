import Link from 'next/link';
import { notFound } from 'next/navigation';
import { percentual } from '@gm/core';
import { data } from '@/lib/formatos';
import { exigirEquipe } from '@/lib/sessao';
type Linha = { nome: string; concluidas: number; total: number; ultimo_acesso: string | null; nota: number | null };
export default async function Turma({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await exigirEquipe(), id = Number((await params).id) || 0;
  const [{ data: c }, { data: l, error }, { count }] = await Promise.all([db.from('cursos').select('titulo').eq('id', id).maybeSingle(), db.rpc('painel_turma', { p_curso: id }), db.from('perguntas').select('id,aulas!inner(curso_id)', { count: 'exact', head: true }).eq('aulas.curso_id', id).is('resposta', null)]);
  if (!c || error) notFound();
  const alunos = (l ?? []) as Linha[], notas = alunos.flatMap((a) => (a.nota ? [a.nota] : [])), semana = Date.now() - 7 * 864e5;
  const parado = (a: Linha) => !a.ultimo_acesso || new Date(a.ultimo_acesso).getTime() < semana;
  const n: [string, string | number][] = [['Alunos', alunos.length], ['Progresso médio', `${alunos.length ? Math.round(alunos.reduce((s, a) => s + percentual(a.concluidas, a.total), 0) / alunos.length) : 0}%`], ['Parados há mais de 7 dias', alunos.filter(parado).length], ['Perguntas sem resposta', count ?? 0], ['Nota média', notas.length ? (notas.reduce((s, x) => s + x, 0) / notas.length).toFixed(1).replace('.', ',') : 'Sem notas']];
  return <><p className="text-sm"><Link className="elo" href={`/painel/cursos/${id}`}>{c.titulo}</Link></p><h1 className="h2 mt-3">Turma</h1><dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{n.map(([t, v]) => <div key={t} className="cartao"><dt className="text-sm text-slate-300">{t}</dt><dd className="titulo mt-2 text-3xl">{v}</dd></div>)}</dl>
    {alunos.length ? <div className="mt-8 overflow-x-auto"><table className="w-full min-w-[36rem] text-left text-sm"><thead className="text-slate-400"><tr>{['Aluno', 'Aulas concluídas', 'Última atividade', 'Nota'].map((t) => <th key={t} className="py-3 pr-4">{t}</th>)}</tr></thead><tbody className="divide-y divide-white/10 border-y border-white/10">{alunos.map((a, i) => <tr key={i}><td className="py-3 pr-4 font-bold">{a.nome || 'Sem nome'}</td><td className="pr-4">{a.concluidas} de {a.total}</td><td className="pr-4">{a.ultimo_acesso ? data(a.ultimo_acesso) : 'Ainda não começou'}{parado(a) ? ' (parado)' : ''}</td><td>{a.nota ?? ''}</td></tr>)}</tbody></table></div> : <p className="mt-8 text-slate-300">Os alunos aparecem aqui quando assinam ou começam o curso.</p>}</>;
}
