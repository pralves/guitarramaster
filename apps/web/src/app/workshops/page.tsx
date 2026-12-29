import type { Metadata } from 'next';
import Link from 'next/link';
import { Pagina } from '@/components/Estrutura';
import { CartaoWorkshop, Grade, Titulo, Vazio } from '@/components/Secoes';
import { supabaseServidor } from '@/lib/supabase/server';
import type { Workshop } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Workshops', description: 'Workshops presenciais de guitarra no Rio de Janeiro com Alexandre Valladão.' };
export default async function Workshops() {
  const db = await supabaseServidor(), { data, error } = await db.from('workshops').select('*').eq('publicado', true).order('inicio'); if (error) throw new Error(error.message);
  const ws = (data ?? []) as Workshop[], prox = ws.filter((w) => new Date(w.inicio) > new Date()), fim = ws.filter((w) => new Date(w.inicio) <= new Date()).reverse();
  return <Pagina><Titulo titulo="Workshops">Encontros presenciais de guitarra no Rio de Janeiro, com vagas limitadas.</Titulo>{prox.length ? <Grade>{prox.map((w) => <CartaoWorkshop key={w.id} w={w} />)}</Grade> : <Vazio>A próxima data será anunciada em breve. <Link className="elo" href="/cadastro">Crie sua conta</Link> e marque que quer receber novidades.</Vazio>}{fim.length > 0 && <section className="mt-14"><h2 className="titulo text-3xl">Já aconteceram</h2><Grade>{fim.map((w) => <CartaoWorkshop key={w.id} w={w} />)}</Grade></section>}</Pagina>;
}
