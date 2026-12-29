import Link from 'next/link';
import { reais } from '@gm/core';
import { data, liberado } from '@/lib/formatos';
import { NOME_FORMATO, type Curso } from '@/lib/tipos';

export function CartaoCurso({ c, aulas }: { c: Curso; aulas: number }) {
  return (
    <Link href={`/cursos/${c.slug}`} className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5 transition hover:bg-white/10">
      {c.banner_url && <img src={c.banner_url} alt="" className="aspect-[16/9] w-full object-cover" loading="lazy" />}
      <div className="flex flex-1 flex-col p-6">
        <p className="text-xs font-semibold text-orange-300">{NOME_FORMATO[c.formato]}{c.nivel ? `, ${c.nivel}` : ''}</p>
        <h3 className="titulo mt-3 text-2xl group-hover:text-orange-300">{c.titulo}</h3>
        {c.resumo && <p className="mt-3 text-sm leading-relaxed text-slate-300">{c.resumo}</p>}
        <p className="mt-4 text-sm text-slate-400">{aulas} {aulas === 1 ? 'aula' : 'aulas'}{c.inicio ? `, começa em ${data(c.inicio)}` : !liberado(c.libera_em) ? `, abre em ${data(c.libera_em!)}` : ''}</p>
        <p className="mt-auto pt-5 text-xl font-bold">{c.gratuito ? 'Grátis' : c.preco_mensal_centavos ? <>{reais(c.preco_mensal_centavos)}<span className="text-sm font-normal text-slate-400"> por mês</span></> : null}</p>
      </div>
    </Link>
  );
}
