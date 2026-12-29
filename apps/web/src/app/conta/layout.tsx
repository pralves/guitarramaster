import Link from 'next/link';
import type { ReactNode } from 'react';
import { exigirLogin } from '@/lib/sessao';
export default async function LayoutConta({ children }: { children: ReactNode }) {
  const { db } = await exigirLogin(), { data } = await db.rpc('minhas_conversas'), novas = ((data ?? []) as { novas: number }[]).reduce((s, c) => s + Number(c.novas), 0);
  const itens = [['', 'Meus cursos e dados'], ['/particulares', 'Aulas particulares'], ['/publicacoes', 'Minhas publicações'], ['/bandas', 'Meus anúncios'], ['/curriculo', 'Currículo musical'], ['/mensagens', `Mensagens${novas ? ` (${novas})` : ''}`], ['/pedidos', 'Pedidos']];
  return <><nav aria-label="Minha área" className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-3 px-6 pt-6 text-sm font-semibold text-slate-300">{itens.map(([h, t]) => <Link key={h} href={`/conta${h}`} className="hover:text-orange-300">{t}</Link>)}</nav>{children}</>;
}
