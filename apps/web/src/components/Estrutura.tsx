import Link from 'next/link';
import type { ReactNode } from 'react';
import { sessao } from '@/lib/sessao';
import { sair } from '@/lib/acoes/auth';
import { EMPRESA } from '@/lib/config';
import { Itens, Suspenso } from './Menu';

const MENU = [['/cursos', 'Cursos'], ['/workshops', 'Workshops'], ['/videoblog', 'Videoblog'], ['/entrevistas', 'Entrevistas'], ['/comunidade', 'Comunidade'], ['/bandas', 'Bandas e músicos'], ['/loja', 'Loja'], ['/professor', 'Professor'], ['/depoimentos', 'Depoimentos']] as const;
const CONTA = [['/conta', 'Meus estudos'], ['/conta/particulares', 'Aulas particulares'], ['/conta/publicacoes', 'Minhas publicações'], ['/conta/bandas', 'Meus anúncios'], ['/conta/curriculo', 'Currículo musical'], ['/conta/mensagens', 'Mensagens'], ['/conta/pedidos', 'Pedidos']] as const;
const PAPEL = { aluno: 'Conta de aluno', professor: 'Conta de professor', admin: 'Conta de administrador' };
export async function Topo() {
  const { perfil } = await sessao(), equipe = perfil && perfil.papel !== 'aluno' && !perfil.bloqueado;
  const admin = equipe && <Link href="/painel" className="rounded-full bg-orange-400 px-5 py-2.5 text-sm font-bold text-orange-950 hover:bg-orange-300">Administração</Link>;
  const quem = perfil && <div className="border-b border-white/10 pb-4"><p className="font-bold">{perfil.nome || 'Sem nome'}</p><p className="mt-0.5 break-all text-xs text-slate-400">{perfil.email}</p><p className="mt-1 text-xs font-semibold text-orange-300">{PAPEL[perfil.papel]}</p></div>;
  const sairF = <form action={sair}><button className="font-semibold text-slate-300 hover:text-white">Sair</button></form>, entrar = <Link href="/entrar" className="text-sm font-semibold hover:text-orange-300">Entrar</Link>;
  const gratis = <Link href="/cadastro?proximo=/cursos/minicurso" className="rounded-full bg-orange-400 px-5 py-2.5 text-center text-sm font-bold text-orange-950 hover:bg-orange-300">Começar grátis</Link>;
  return (
    <header className="relative z-30 mx-auto flex max-w-[96rem] items-center justify-between gap-6 px-6 py-3 xl:px-12">
      <Link href="/" aria-label="Guitarra Master, página inicial" className="shrink-0"><img src="/images/logo.png" alt="Guitarra Master" width={400} height={150} className="h-14 w-auto xl:h-16" /></Link>
      <nav aria-label="Principal" className="hidden flex-wrap justify-center gap-x-5 gap-y-1 text-[0.85rem] font-semibold text-slate-200 lg:flex xl:gap-x-6"><Itens itens={MENU} className="whitespace-nowrap py-1 hover:text-orange-300" /></nav>
      <div className="hidden shrink-0 items-center gap-4 lg:flex">{admin}{perfil ? <Suspenso rotulo={<>Minha área</>} className="list-none rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold hover:border-orange-300" painel="absolute right-0 mt-3 w-72 space-y-3 rounded-2xl border border-white/10 bg-cartao p-5 text-sm shadow-2xl">{quem}<nav aria-label="Minha área, atalhos" className="flex flex-col gap-1"><Itens itens={CONTA} className="py-1 font-semibold text-slate-200 hover:text-orange-300" atual="" /></nav><div className="border-t border-white/10 pt-3">{sairF}</div></Suspenso> : <>{entrar}{gratis}</>}</div>
      <div className="lg:hidden"><Suspenso rotulo="Menu" className="list-none rounded-full border border-white/25 px-5 py-2.5 text-sm font-bold" painel="absolute right-0 mt-3 max-h-[80vh] w-72 space-y-4 overflow-y-auto rounded-2xl border border-white/10 bg-cartao p-6 text-sm shadow-2xl">{quem}{admin && <div className="flex">{admin}</div>}<nav aria-label="Principal, celular" className="flex flex-col"><Itens itens={MENU} className="py-2 font-semibold text-slate-100 hover:text-orange-300" /></nav><div className="flex flex-col gap-1 border-t border-white/10 pt-3">{perfil ? <><Itens itens={CONTA} className="py-1.5 font-semibold text-slate-300 hover:text-orange-300" atual="" /><div className="pt-2">{sairF}</div></> : <div className="flex flex-col gap-4 pt-1">{entrar}{gratis}</div>}</div></Suspenso></div>
    </header>
  );
}
export function Rodape() {
  return (
    <footer className="mt-10 border-t border-white/10"><div className="mx-auto max-w-[96rem] px-6 py-12 text-sm text-slate-300 xl:px-12">
      <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">{([['Aprender', [['/cursos/minicurso', 'Minicurso grátis'], ['/cursos#catalogo', 'Cursos'], ['/cursos#particulares', 'Aulas particulares'], ['/workshops', 'Workshops']]], ['Explorar', [['/videoblog', 'Videoblog'], ['/entrevistas', 'Entrevistas'], ['/professor', 'Professor'], ['/depoimentos', 'Depoimentos']]], ['Participar', [['/comunidade', 'Comunidade'], ['/bandas', 'Anúncios de bandas'], ['/musicos', 'Currículos de músicos'], ['/loja', 'Loja']]], ['Ajuda', [['/cursos#duvidas', 'Dúvidas comuns'], ['/termos', 'Termos de uso'], ['/privacidade', 'Privacidade']]]] as [string, [string, string][]][]).map(([t, l]) => <div key={t}><p className="font-bold text-white">{t}</p><ul className="mt-3 space-y-2">{l.map(([h, n]) => <li key={h}><Link href={h} className="hover:text-orange-300">{n}</Link></li>)}</ul></div>)}</div>
      <div className="mt-10 border-t border-white/10 pt-6 text-slate-400"><p>© {new Date().getFullYear()} Alexandre Valladão | Guitarra Master. <a href={`mailto:${EMPRESA.email}`} className="elo">{EMPRESA.email}</a></p>
      <p className="mt-3 text-xs">{EMPRESA.nome}, CNPJ {EMPRESA.cnpj}. {EMPRESA.endereco}.</p></div></div>
    </footer>
  );
}
export const Pagina = ({ children, estreita }: { children: ReactNode; estreita?: boolean }) => <main className={`mx-auto px-6 py-10 ${estreita ? 'max-w-lg' : 'max-w-6xl'}`}>{children}</main>;
