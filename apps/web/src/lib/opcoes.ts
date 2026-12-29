import 'server-only';
import { exigirEquipe } from './sessao';
import type { Instrumento, Trilha } from './tipos';
export async function opcoesCurso() {
  const { db, admin } = await exigirEquipe();
  const [i, t, p] = await Promise.all([db.from('instrumentos').select('*').eq('ativo', true).order('ordem'), db.from('trilhas').select('*').order('ordem'), admin ? db.from('perfis').select('id,nome,email').in('papel', ['professor', 'admin']) : Promise.resolve({ data: [] })]);
  return { db, admin, instrumentos: (i.data ?? []) as Instrumento[], trilhas: (t.data ?? []) as Trilha[], professores: (p.data ?? []) as { id: string; nome: string; email: string }[] };
}
