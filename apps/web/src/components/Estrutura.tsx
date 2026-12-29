import Link from 'next/link';
import type { ReactNode } from 'react';
import { sessao } from '@/lib/sessao';
import { sair } from '@/lib/acoes/auth';
import { EMPRESA } from '@/lib/config';

const MENU = [['/cursos', 'Cursos'], ['/cursos/minicurso', 'Minicurso grátis'], ['/#professor', 'Professor'], ['/#depoimentos', 'Depoimentos']] as const;
export async function Topo() {
  const { perfil } = await sessao();
  const equipe = perfil && perfil.papel !== 'aluno' && !perfil.bloqueado;
  const itens = <>{MENU.map(([h, t]) => <Link key={h} href={h} className="hover:text-white">{t}</Link>)}
    {equipe && <Link href="/painel" className="text-orange-300 hover:text-white">Painel</Link>}
    {perfil ? <><Link href="/conta" className="hover:text-white">Minha área</Link><form action={sair}><button className="uppercase tracking-widest hover:text-white">Sair</button></form></> : <Link href="/entrar" className="rounded-full bg-orange-400 px-5 py-2.5 text-orange-950 hover:bg-orange-300">Entrar</Link>}</>;
  return (
    <header className="relative z-20 mx-auto flex max-w-[96rem] items-center justify-between gap-6 px-6 py-4 xl:px-12">
      <Link href="/" aria-label="Guitarra Master, página inicial"><img src="/images/logo.png" alt="Guitarra Master" width={400} height={150} className="h-14 w-auto md:h-20" /></Link>
      <nav aria-label="Principal" className="hidden items-center gap-8 text-xs font-semibold uppercase tracking-widest text-slate-300 lg:flex">{itens}</nav>
      <details className="relative lg:hidden"><summary className="list-none rounded-full border border-white/20 px-5 py-2.5 text-xs font-bold uppercase tracking-widest">Menu</summary>
        <nav aria-label="Principal" className="absolute right-0 mt-3 flex w-60 flex-col items-start gap-5 rounded-2xl border border-white/10 bg-cartao p-6 text-xs font-semibold uppercase tracking-widest text-slate-200 shadow-2xl">{itens}</nav></details>
    </header>
  );
}
export function Rodape() {
  return (
    <footer className="mx-auto mt-16 max-w-[96rem] border-t border-white/10 px-6 py-8 text-sm text-slate-400 xl:px-12">
      <div className="flex flex-wrap justify-between gap-4"><p>© {new Date().getFullYear()} Alexandre Valladão | Guitarra Master</p>
        <p className="flex flex-wrap gap-5"><Link href="/termos" className="hover:text-white">Termos de uso</Link><Link href="/privacidade" className="hover:text-white">Privacidade</Link><a href={`mailto:${EMPRESA.email}`} className="hover:text-white">{EMPRESA.email}</a></p></div>
      <p className="mt-3 text-xs">{EMPRESA.nome}, CNPJ {EMPRESA.cnpj}. {EMPRESA.endereco}.</p>
    </footer>
  );
}
export const Pagina = ({ children, estreita }: { children: ReactNode; estreita?: boolean }) => <main className={`mx-auto px-6 py-10 ${estreita ? 'max-w-lg' : 'max-w-6xl'}`}>{children}</main>;
