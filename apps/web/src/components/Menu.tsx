'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
const ativo = (p: string, h: string) => p === h || p.startsWith(`${h}/`) || (h === '/bandas' && p.startsWith('/musicos')) || (h === '/cursos' && p.startsWith('/aprender'));
export function Itens({ itens, className, atual = 'text-orange-300' }: { itens: readonly (readonly [string, string])[]; className: string; atual?: string }) { const p = usePathname(); return <>{itens.map(([h, t]) => <Link key={h} href={h} aria-current={ativo(p, h) ? 'page' : undefined} className={`${className} ${ativo(p, h) ? atual : ''}`}>{t}</Link>)}</>; }
/** Menu suspenso que fecha ao navegar, com Esc ou ao clicar fora. */
export function Suspenso({ rotulo, children, className, painel }: { rotulo: ReactNode; children: ReactNode; className: string; painel: string }) {
  const d = useRef<HTMLDetailsElement>(null), p = usePathname();
  useEffect(() => { d.current?.removeAttribute('open'); }, [p]);
  useEffect(() => { const f = (e: Event) => { const x = d.current; if (x?.open && (e instanceof KeyboardEvent ? e.key === 'Escape' : !x.contains(e.target as Node))) { x.removeAttribute('open'); if (e instanceof KeyboardEvent) x.querySelector('summary')?.focus(); } }; document.addEventListener('click', f); document.addEventListener('keydown', f); return () => { document.removeEventListener('click', f); document.removeEventListener('keydown', f); }; }, []);
  return <details ref={d} className="relative"><summary className={className}>{rotulo}</summary><div className={painel}>{children}</div></details>;
}
export function MenuPainel({ grupos }: { grupos: { nome: string; itens: { h: string; t: string; n?: number }[] }[] }) {
  const p = usePathname(), at = (h: string) => (h === '/painel' ? p === h : p === h || p.startsWith(`${h}/`));
  const lista = <div className="space-y-6">{grupos.map((g) => <div key={g.nome}><p className="text-xs font-semibold text-slate-400">{g.nome}</p><ul className="mt-2 space-y-0.5">{g.itens.map((i) => <li key={i.h}><Link href={i.h} aria-current={at(i.h) ? 'page' : undefined} className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-semibold ${at(i.h) ? 'bg-orange-400 text-orange-950' : 'text-slate-200 hover:bg-white/10'}`}>{i.t}{!!i.n && <span className={`rounded-full px-2 text-xs ${at(i.h) ? 'bg-orange-950 text-orange-100' : 'bg-orange-400 text-orange-950'}`}>{i.n}</span>}</Link></li>)}</ul></div>)}</div>;
  const atual = grupos.flatMap((g) => g.itens).find((i) => at(i.h));
  return <nav aria-label="Administração"><div className="hidden lg:block">{lista}</div><details key={p} className="cartao lg:hidden"><summary className="font-bold">Administração: {atual?.t ?? 'menu'}</summary><div className="mt-5">{lista}</div></details></nav>;
}
export function Abas({ itens, raiz }: { itens: readonly (readonly [string, string])[]; raiz: string }) { const p = usePathname(); return <>{itens.map(([h, t]) => { const at = h === raiz ? p === h : p.startsWith(h); return <Link key={h} href={h} aria-current={at ? 'page' : undefined} className={`whitespace-nowrap rounded-full px-4 py-2 ${at ? 'bg-orange-400 text-orange-950' : 'hover:bg-white/10'}`}>{t}</Link>; })}</>; }
