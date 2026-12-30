'use client';
import { useState } from 'react';
import { pedirParticular } from '@/lib/acoes/comunidade';
import { Formulario } from './Forms';
const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', ...o });
const dia = f({ weekday: 'short', day: '2-digit', month: '2-digit' }), hora = f({ hour: '2-digit', minute: '2-digit' });
const agrupar = (hs: string[]) => { const m = new Map<string, string[]>(); for (const h of hs) { const k = dia.format(new Date(h)); m.set(k, [...(m.get(k) ?? []), h]); } return [...m]; };
/** O aluno marca até 3 horários livres; o professor confirma um deles. */
export function FormParticular({ instrumentos, instrumento, horarios, saldo }: { instrumentos: string[]; instrumento: string; horarios: string[]; saldo: { total: number; usadas: number } | null }) {
  const [op, setOp] = useState<string[]>([]), dias = agrupar(horarios), resta = saldo ? saldo.total - saldo.usadas : 0;
  return <Formulario acao={async (e, d) => { const r = await pedirParticular(e, d); if (r?.ok) setOp([]); return r; }} limparAoSalvar className="space-y-5">
    {saldo ? <label className="rotulo">Tipo de aula<select className="campo" name="modalidade" defaultValue={resta > 0 ? 'mensal' : 'avulsa'}><option value="mensal" disabled={resta < 1}>Do plano mensal ({resta} {resta === 1 ? 'restante' : 'restantes'} neste mês)</option><option value="avulsa">Avulsa</option></select></label> : <input type="hidden" name="modalidade" value="avulsa" />}
    <label className="rotulo">Instrumento<select className="campo" name="instrumento" defaultValue={instrumento}>{instrumentos.map((i) => <option key={i}>{i}</option>)}</select></label>
    <label className="rotulo">O que você quer trabalhar *<textarea className="campo" name="objetivo" rows={3} required minLength={5} maxLength={1500} placeholder="Ex.: improvisar em blues, preparar uma música, corrigir a palhetada" /></label>
    {dias.length > 0 && <fieldset><legend className="rotulo">Horários livres, marque até 3</legend><div className="mt-3 max-h-80 space-y-4 overflow-y-auto pr-2">{dias.map(([d, hs]) => <div key={d} className="grid grid-cols-[5.5rem_1fr] items-start gap-3"><p className="pt-2 text-sm font-semibold capitalize text-slate-300">{d}</p><div className="flex flex-wrap gap-2">{hs.map((h) => { const on = op.includes(h); return <label key={h} className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-orange-300 ${on ? 'border-orange-400 bg-orange-400 text-orange-950' : op.length > 2 ? 'border-white/10 text-slate-400' : 'border-white/25 hover:border-orange-300'}`}><input type="checkbox" className="sr-only" name="opcoes" value={h} checked={on} disabled={!on && op.length > 2} onChange={() => setOp(on ? op.filter((x) => x !== h) : [...op, h])} />{hora.format(new Date(h))}</label>; })}</div></div>)}</div><p className="dica">Horário de Brasília.</p></fieldset>}
    <label className="rotulo">{dias.length ? 'Prefere outro horário? Escreva aqui' : 'Dias e horários que prefere *'}<input className="campo" name="preferencias" required={!dias.length} maxLength={500} placeholder="Terças e quintas, depois das 19h" /></label>
    <button className="btn w-full">Pedir aula</button><p className="dica">Você só paga depois que o professor confirmar.</p></Formulario>;
}
