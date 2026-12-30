import Link from 'next/link';
import { reais } from '@gm/core';
import { data, liberado } from '@/lib/formatos';
import { NOME_FORMATO, type Curso } from '@/lib/tipos';
import { Arte } from './Arte';
export function CartaoCurso({ c, aulas }: { c: Curso; aulas: number }) {
  return (
    <Link href={`/cursos/${c.slug}`} className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5 transition hover:border-orange-300/60 hover:bg-white/10">
      {c.banner_url ? <img src={c.banner_url} alt="" className="aspect-[16/9] w-full object-cover" loading="lazy" /> : <Arte motivo="braco" semente={c.slug} className="aspect-[16/9] w-full" />}
      <div className="flex flex-1 flex-col p-6">
        <h3 className="titulo text-3xl group-hover:text-orange-300">{c.titulo}</h3>
        {c.resumo && <p className="mt-3 leading-relaxed text-slate-300">{c.resumo}</p>}
        <dl className="mt-5 grid grid-cols-3 gap-3 border-y border-white/10 py-4 text-sm">{[['Aulas', aulas], ['Nível', (c.nivel ?? '').replace('Nível ', '') || 'Livre'], ['Formato', NOME_FORMATO[c.formato]]].map(([t, v]) => <div key={t}><dt className="text-slate-400">{t}</dt><dd className="mt-0.5 font-semibold">{v}</dd></div>)}</dl>
        <div className="mt-auto flex items-end justify-between gap-4 pt-5"><p className="text-2xl font-bold">{c.gratuito ? 'Grátis' : c.preco_mensal_centavos ? <>{reais(c.preco_mensal_centavos)}<span className="text-sm font-normal text-slate-400"> por mês</span></> : null}</p><span className="text-sm font-semibold text-orange-300">{c.inicio ? `Começa em ${data(c.inicio)}` : !liberado(c.libera_em) ? `Abre em ${data(c.libera_em!)}` : 'Ver o curso'}</span></div>
      </div>
    </Link>
  );
}
