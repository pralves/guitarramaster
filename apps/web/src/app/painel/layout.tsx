import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { exigirEquipe } from '@/lib/sessao';
export const metadata: Metadata = { title: 'Painel', robots: { index: false } };
export default async function LayoutPainel({ children }: { children: ReactNode }) {
  const { admin } = await exigirEquipe();
  const itens = [['', 'Resumo'], ['/cursos', 'Cursos'], ['/perguntas', 'Perguntas'], ['/particulares', 'Aulas particulares'], ...(admin ? [['/aprovacoes', 'Aprovações'], ['/workshops', 'Workshops'], ['/videoblog', 'Videoblog'], ['/entrevistas', 'Entrevistas'], ['/comunidade', 'Comunidade'], ['/bandas', 'Bandas e músicos'], ['/loja', 'Loja'], ['/pedidos', 'Pedidos'], ['/banners', 'Banners'], ['/vendas', 'Assinaturas'], ['/usuarios', 'Usuários'], ['/catalogo', 'Instrumentos e trilhas']] : [])];
  return <div className="mx-auto grid max-w-[96rem] gap-8 px-6 py-6 lg:grid-cols-[13rem_1fr] xl:px-12"><nav aria-label="Painel" className="flex flex-wrap gap-x-5 gap-y-3 text-sm font-semibold text-slate-300 lg:flex-col lg:border-r lg:border-white/10 lg:pt-3">{itens.map(([h, t]) => <Link key={h} href={`/painel${h}`} className="hover:text-orange-300">{t}</Link>)}</nav><main className="min-w-0">{children}</main></div>;
}
