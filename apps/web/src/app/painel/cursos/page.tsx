import Link from 'next/link';
import { reais } from '@gm/core';
import { Cabeca, Estado } from '@/components/Painel';
import { data } from '@/lib/formatos';
import { exigirEquipe } from '@/lib/sessao';
import { NOME_FORMATO, NOME_STATUS, type Curso } from '@/lib/tipos';
export default async function Lista() {
  const { db, perfil, admin } = await exigirEquipe();
  let q = db.from('cursos').select('*,aulas(id)').order('ordem').order('id'); if (!admin) q = q.eq('professor_id', perfil.id);
  const { data: cs } = await q;
  return <><Cabeca titulo="Cursos e aulas" acao={<><Link href="/cursos" className="btn2 mini">Ver no site</Link><Link href="/painel/cursos/novo" className="btn mini">Novo curso</Link></>}>Abra um curso para editar dados, aulas, vídeos e materiais. Em Turma, veja quem está avançando.</Cabeca>
    <div className="mt-8 overflow-x-auto"><table className="w-full min-w-[46rem] text-left text-sm"><thead className="text-slate-400"><tr>{['Curso', 'Formato', 'Início', 'Aulas', 'Preço', 'Situação', ''].map((t) => <th key={t} className="py-3 pr-4 font-semibold">{t}</th>)}</tr></thead>
      <tbody className="divide-y divide-white/10 border-y border-white/10">{((cs ?? []) as (Curso & { aulas: { id: number }[] })[]).map((c) => <tr key={c.id}><td className="py-3 pr-4 font-bold"><Link className="hover:text-orange-300" href={`/painel/cursos/${c.id}`}>{c.titulo}</Link></td><td className="pr-4">{NOME_FORMATO[c.formato]}</td><td className="whitespace-nowrap pr-4">{c.inicio ? data(c.inicio) : c.libera_em ? data(c.libera_em) : ''}</td><td className="pr-4">{c.aulas.length}</td><td className="whitespace-nowrap pr-4">{c.gratuito ? 'Grátis' : c.preco_mensal_centavos ? reais(c.preco_mensal_centavos) : ''}</td><td className="pr-4"><Estado tom={c.status === 'publicado' ? 'ok' : c.status === 'em_aprovacao' || c.status === 'recusado' ? 'alerta' : 'neutro'}>{NOME_STATUS[c.status]}</Estado>{c.em_breve && c.status !== 'publicado' && <span className="ml-2 text-xs text-slate-400">no calendário</span>}</td><td className="whitespace-nowrap"><Link className="elo mr-4" href={`/painel/cursos/${c.id}`}>Editar</Link><Link className="elo" href={`/painel/cursos/${c.id}/turma`}>Turma</Link></td></tr>)}</tbody></table></div>
    {!cs?.length && <p className="mt-6 text-slate-300">Nenhum curso ainda. Crie o primeiro.</p>}</>;
}
