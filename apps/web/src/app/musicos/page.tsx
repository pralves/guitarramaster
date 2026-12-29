import type { Metadata } from 'next';
import Link from 'next/link';
import { Pagina } from '@/components/Estrutura';
import { CartaoMusico, Filtro, Grade, Paginas, Titulo, Vazio, Voltar } from '@/components/Secoes';
import { ESTADOS } from '@/lib/formatos';
import { supabaseServidor } from '@/lib/supabase/server';
import type { Curriculo } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Músicos', description: 'Currículos musicais dos associados do Guitarra Master.' };
const N = 18;
export default async function Musicos({ searchParams }: { searchParams: Promise<{ instrumento?: string; estado?: string; p?: string }> }) {
  const s = await searchParams, p = Math.max(1, Math.floor(Number(s.p)) || 1), estado = ESTADOS.find((e) => e === s.estado), db = await supabaseServidor(), { data: ins } = await db.from('instrumentos').select('nome').eq('ativo', true).order('ordem'), instrumento = (ins ?? []).find((i) => i.nome === s.instrumento)?.nome as string | undefined;
  let q = db.from('curriculos').select('*').eq('status', 'aprovado').order('updated_at', { ascending: false }).range((p - 1) * N, p * N); if (estado) q = q.eq('estado', estado); if (instrumento) q = q.contains('instrumentos', [instrumento]);
  const { data, error } = await q; if (error) throw new Error(error.message);
  const cs = (data ?? []) as Curriculo[];
  return <Pagina><Voltar href="/bandas">Bandas e músicos</Voltar><div className="mt-4"><Titulo titulo="Músicos" acao={<Link className="btn" href="/conta/curriculo">Criar meu currículo</Link>}>Currículos musicais dos associados.</Titulo></div><form className="mt-8 flex flex-wrap items-end gap-4"><Filtro nome="instrumento" rotulo="Instrumento" valor={instrumento} opcoes={(ins ?? []).map((i) => [i.nome, i.nome])} /><Filtro nome="estado" rotulo="Estado" valor={estado} opcoes={ESTADOS.map((e) => [e, e])} /><button className="btn2 mini mb-0.5">Filtrar</button></form>{cs.length ? <Grade>{cs.slice(0, N).map((c) => <CartaoMusico key={c.user_id} c={c} />)}</Grade> : <Vazio>Nenhum currículo encontrado.</Vazio>}<Paginas p={p} mais={cs.length > N} query={{ instrumento, estado }} base="/musicos" /></Pagina>;
}
