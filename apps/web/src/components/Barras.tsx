import { reais } from '@gm/core';
import { nomeMes, soma, type Lancamento } from '@/lib/financeiro';
export function Barras({ l, meses }: { l: Lancamento[]; meses: string[] }) {
  const v = meses.map((m) => ({ m, t: soma(l.filter((x) => new Date(new Date(x.quando).getTime() - 3 * 3600e3).toISOString().slice(0, 7) === m)) })), max = Math.max(1, ...v.map((x) => x.t));
  return <ol className="mt-6 grid h-48 gap-3" style={{ gridTemplateColumns: `repeat(${v.length}, minmax(0,1fr))` }}>{v.map((x) => <li key={x.m} className="flex h-full flex-col justify-end text-center text-xs"><span className="mb-1 text-slate-200">{x.t ? reais(x.t) : ''}</span><span aria-hidden className={`rounded-t-md ${x.t ? 'bg-orange-400' : 'bg-white/10'}`} style={{ height: `${Math.max(2, (x.t / max) * 70)}%` }} /><span className="mt-2 capitalize text-slate-400">{nomeMes(x.m, true)}</span></li>)}</ol>;
}
