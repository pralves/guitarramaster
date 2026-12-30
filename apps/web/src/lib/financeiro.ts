import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { nomeAssinatura } from './tipos';
export const ORIGENS = ['Cursos', 'Aulas particulares', 'Workshops', 'Loja'] as const;
export interface Lancamento { id: string; quando: string; origem: (typeof ORIGENS)[number]; descricao: string; cliente: string; email: string; valor: number; devolvido: boolean }
type Pessoa = { nome: string; email: string } | null;
/** O Supabase devolve até 1000 linhas por vez; aqui lemos todas. */
async function todas<T>(q: (de: number, ate: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>) { const r: T[] = []; for (let i = 0; ; i += 1000) { const { data, error } = await q(i, i + 999); if (error) throw new Error(error.message); r.push(...((data ?? []) as T[])); if ((data as unknown[] | null ?? []).length < 1000) return r; } }
/** Tudo o que foi recebido no período, antes das taxas do Mercado Pago. Devoluções vêm marcadas. */
export async function lancamentos(db: SupabaseClient, de: string, ate: string): Promise<Lancamento[]> {
  const [pg, pd] = await Promise.all([
    todas<{ id: string; valor_centavos: number; status: string; pago_em: string; assinaturas: { particular: boolean; cursos: { titulo: string } | null; trilhas: { nome: string } | null; perfis: Pessoa } }>((a, b) => db.from('pagamentos').select('id,valor_centavos,status,pago_em,assinaturas(particular,cursos(titulo),trilhas(nome),perfis(nome,email))').in('status', ['approved', 'refunded', 'charged_back']).gte('pago_em', de).lt('pago_em', ate).order('pago_em', { ascending: false }).order('id').range(a, b)),
    todas<{ id: string; tipo: string; titulo: string; valor_centavos: number; frete_centavos: number; status: string; pago_em: string; perfis: Pessoa }>((a, b) => db.from('pedidos').select('id,tipo,titulo,valor_centavos,frete_centavos,status,pago_em,perfis(nome,email)').in('status', ['pago', 'enviado', 'entregue', 'devolvido']).gte('pago_em', de).lt('pago_em', ate).order('pago_em', { ascending: false }).order('id').range(a, b))]);
  return [...pg.map((p): Lancamento => ({ id: p.id, quando: p.pago_em, origem: p.assinaturas.particular ? 'Aulas particulares' : 'Cursos', descricao: nomeAssinatura(p.assinaturas), cliente: p.assinaturas.perfis?.nome ?? '', email: p.assinaturas.perfis?.email ?? '', valor: p.valor_centavos, devolvido: p.status !== 'approved' })),
    ...pd.filter((p) => p.valor_centavos + p.frete_centavos > 0).map((p): Lancamento => ({ id: p.id, quando: p.pago_em, origem: p.tipo === 'produto' ? 'Loja' : p.tipo === 'workshop' ? 'Workshops' : 'Aulas particulares', descricao: p.titulo, cliente: p.perfis?.nome ?? '', email: p.perfis?.email ?? '', valor: p.valor_centavos + p.frete_centavos, devolvido: p.status === 'devolvido' }))].sort((a, b) => b.quando.localeCompare(a.quando));
}
export const soma = (l: Lancamento[]) => l.filter((x) => !x.devolvido).reduce((s, x) => s + x.valor, 0);
/** "2027-01" e um deslocamento em meses; mês atual no horário de Brasília. */
export const mesAtual = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 7);
export const mudaMes = (m: string, n: number) => { const [a, b] = m.split('-').map(Number); return new Date(Date.UTC(a!, b! - 1 + n, 1)).toISOString().slice(0, 7); };
export const lerMes = (m?: string) => (m && /^20\d\d-(0[1-9]|1[0-2])$/.test(m) ? m : mesAtual());
export const inicioMes = (m: string) => `${m}-01T00:00:00-03:00`;
export const nomeMes = (m: string, curto = false) => new Intl.DateTimeFormat('pt-BR', { month: curto ? 'short' : 'long', ...(curto ? {} : { year: 'numeric' }), timeZone: 'UTC' }).format(new Date(`${m}-01`)).replace('.', '');
