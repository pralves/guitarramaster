import type { ReactNode } from 'react';
import { Abas } from '@/components/Menu';
import { exigirLogin } from '@/lib/sessao';
export default async function LayoutConta({ children }: { children: ReactNode }) {
  const { db } = await exigirLogin(), { data } = await db.rpc('minhas_conversas'), novas = ((data ?? []) as { novas: number }[]).reduce((s, c) => s + Number(c.novas), 0);
  const itens = [['', 'Meus estudos'], ['/particulares', 'Aulas particulares'], ['/publicacoes', 'Minhas publicações'], ['/bandas', 'Meus anúncios'], ['/curriculo', 'Currículo musical'], ['/mensagens', `Mensagens${novas ? ` (${novas})` : ''}`], ['/pedidos', 'Pedidos']];
  return <><div className="border-b border-white/10 bg-fundo"><nav aria-label="Minha área" className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-6 py-3 text-sm font-semibold text-slate-300"><Abas itens={itens.map(([h, t]) => [`/conta${h}`, t!] as const)} raiz="/conta" /></nav></div>{children}</>;
}
