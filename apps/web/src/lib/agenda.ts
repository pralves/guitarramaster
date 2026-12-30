import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
export interface Evento { quando: string; tipo: 'Particular' | 'Aula ao vivo' | 'Workshop'; titulo: string; detalhe: string; href: string; alerta?: string }
export const COR_EVENTO = { Particular: 'bg-orange-400 text-orange-950', 'Aula ao vivo': 'bg-sky-300 text-sky-950', Workshop: 'bg-emerald-300 text-emerald-950' };
type Pa = { id: number; inicio: string; valor_centavos: number | null; modalidade: string; assinatura_id: string | null; instrumento: string | null; perfis: { nome: string } | null; particulares_sala: unknown | null; pedidos: { status: string }[] };
/** Compromissos do período: particulares confirmadas, aulas ao vivo e workshops. */
export async function eventos(db: SupabaseClient, de: string, ate: string, professor?: string): Promise<Evento[]> {
  let qa = db.from('aulas').select('id,ordem,titulo,data_hora,cursos!inner(id,titulo,status,professor_id)').gte('data_hora', de).lt('data_hora', ate); if (professor) qa = qa.eq('cursos.professor_id', professor);
  const [p, a, w] = await Promise.all([db.from('particulares').select('id,inicio,valor_centavos,modalidade,assinatura_id,instrumento,perfis(nome),particulares_sala(particular_id),pedidos(status)').in('status', ['confirmada', 'realizada']).gte('inicio', de).lt('inicio', ate), qa, professor ? Promise.resolve({ data: [] }) : db.from('workshops').select('id,titulo,inicio,local_nome,publicado').gte('inicio', de).lt('inicio', ate)]);
  return [
    ...((p.data ?? []) as unknown as Pa[]).map((x): Evento => ({ quando: x.inicio, tipo: 'Particular', titulo: x.perfis?.nome || 'Aluno', detalhe: x.instrumento ?? '', href: `/painel/particulares#p${x.id}`, alerta: !x.assinatura_id && x.valor_centavos && !x.pedidos.some((o) => o.status === 'pago') ? 'Falta pagar' : !x.particulares_sala ? 'Sem link do Zoom' : undefined })),
    ...((a.data ?? []) as unknown as { id: number; titulo: string; data_hora: string; cursos: { id: number; titulo: string; status: string } }[]).map((x): Evento => ({ quando: x.data_hora, tipo: 'Aula ao vivo', titulo: x.cursos.titulo, detalhe: x.titulo, href: `/painel/cursos/${x.cursos.id}`, alerta: x.cursos.status !== 'publicado' ? 'Curso não publicado' : undefined })),
    ...((w.data ?? []) as { titulo: string; inicio: string; local_nome: string; publicado: boolean }[]).map((x): Evento => ({ quando: x.inicio, tipo: 'Workshop', titulo: x.titulo, detalhe: x.local_nome, href: '/painel/workshops', alerta: x.publicado ? undefined : 'Rascunho' })),
  ].sort((x, y) => x.quando.localeCompare(y.quando));
}
