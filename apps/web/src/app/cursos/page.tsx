import type { Metadata } from 'next';
import { CartaoCurso } from '@/components/CartaoCurso';
import { Pagina } from '@/components/Estrutura';
import { PlanoAnual } from '@/components/Planos';
import { supabaseServidor } from '@/lib/supabase/server';
import type { Curso, Trilha } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Cursos', description: 'Cursos de 4 a 6 aulas com Alexandre Valladão, ao vivo e gravados. Assinatura mensal ou anual.' };
export default async function Cursos() {
  const db = await supabaseServidor();
  const [{ data: cs, error }, { data: ts }] = await Promise.all([db.from('cursos').select('*,aulas(id)').eq('status', 'publicado').order('ordem'), db.from('trilhas').select('*').eq('ativa', true).order('ordem')]);
  if (error) throw new Error(error.message);
  const cursos = (cs ?? []) as (Curso & { aulas: { id: number }[] })[], trilhas = (ts ?? []) as Trilha[];
  const comCurso = trilhas.filter((t) => t.preco_anual_centavos && cursos.some((c) => c.trilha_id === t.id));
  return (
    <Pagina>
      <h1 className="h2">Cursos</h1><p className="mt-4 max-w-2xl text-slate-300">Cada curso tem de 4 a 6 aulas. Assine por mês o curso que quiser, ou por ano uma trilha inteira.</p>
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{cursos.map((c) => <CartaoCurso key={c.id} c={c} aulas={c.aulas.length} />)}</div>
      {!cursos.length && <p className="cartao mt-10">Os primeiros cursos abrem em breve.</p>}
      {comCurso.length > 0 && <section className="mt-16"><h2 className="titulo text-3xl">Plano anual</h2><div className="mt-6 grid gap-5 md:grid-cols-2">{comCurso.map((t) => <PlanoAnual key={t.id} trilha={t} cursos={cursos.filter((c) => c.trilha_id === t.id)} />)}</div></section>}
    </Pagina>
  );
}
