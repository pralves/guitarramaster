import type { Metadata } from 'next';
import Link from 'next/link';
import { Pagina } from '@/components/Estrutura';
import { CartaoProduto, Grade, Titulo, Vazio } from '@/components/Secoes';
import { supabaseServidor } from '@/lib/supabase/server';
import type { Produto } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Loja', description: 'Livros, instrumentos e acessórios escolhidos pelo Guitarra Master.' };
export default async function Loja({ searchParams }: { searchParams: Promise<{ categoria?: string }> }) {
  const { categoria } = await searchParams, db = await supabaseServidor(), { data, error } = await db.from('produtos').select('*').eq('ativo', true).order('ordem').order('titulo'); if (error) throw new Error(error.message);
  const todos = (data ?? []) as Produto[], cats = [...new Set(todos.map((p) => p.categoria))], itens = categoria ? todos.filter((p) => p.categoria === categoria) : todos;
  return <Pagina><Titulo titulo="Loja">Livros, instrumentos e acessórios para quem toca.</Titulo>
    {cats.length > 1 && <nav aria-label="Categorias" className="mt-6 flex flex-wrap gap-3">{['', ...cats].map((c) => <Link key={c} href={c ? `/loja?categoria=${encodeURIComponent(c)}` : '/loja'} aria-current={(categoria ?? '') === c ? 'page' : undefined} className={`selo py-2 ${(categoria ?? '') === c ? 'border-orange-400 text-orange-300' : 'hover:border-orange-300'}`}>{c || 'Tudo'}</Link>)}</nav>}
    {itens.length ? <Grade>{itens.map((p) => <CartaoProduto key={p.id} p={p} />)}</Grade> : <Vazio>Os primeiros produtos chegam em breve.</Vazio>}
    {todos.some((p) => p.tipo === 'afiliado') && <p className="mt-8 text-sm text-slate-400">Publicidade: nos produtos marcados como link de afiliado, a venda e a entrega são do Mercado Livre, e o Guitarra Master pode receber comissão, sem custo para você.</p>}</Pagina>;
}
