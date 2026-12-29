'use client';
import { startTransition, useActionState, type FormEvent, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import type { Estado } from '@/lib/form';

export function Formulario({ acao, children, className, confirmar, limparAoSalvar }: { acao: (e: Estado, f: FormData) => Promise<Estado>; children: ReactNode; className?: string; confirmar?: string; limparAoSalvar?: boolean }) {
  const [estado, enviar, enviando] = useActionState(async (e: Estado, d: { dados: FormData; form: HTMLFormElement }) => {
    const r = await acao(e, d.dados);
    if (r?.ok && limparAoSalvar) d.form.reset();
    return r;
  }, undefined);
  // Envio manual: o React 19 apagaria os campos preenchidos quando houvesse erro.
  const aoEnviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (confirmar && !window.confirm(confirmar)) return;
    const form = e.currentTarget, dados = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => enviar({ dados, form }));
  };
  return (
    <form onSubmit={aoEnviar} className="min-w-0">
      <fieldset disabled={enviando} className={`min-w-0 ${className ?? ''}`}>{children}</fieldset>
      <p role="status" aria-live="polite" className={estado?.erro ? 'mt-3 rounded-xl border border-red-300/40 bg-red-500/10 px-4 py-3 text-sm text-red-100' : estado?.ok ? 'mt-3 rounded-xl border border-emerald-300/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100' : 'hidden'}>{estado?.erro ?? estado?.ok}</p>
    </form>
  );
}
export function BotaoAcao({ children, className = 'elo text-xs', confirmar }: { children: ReactNode; className?: string; confirmar?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} onClick={(e) => { if (confirmar && !window.confirm(confirmar)) e.preventDefault(); }}>{children}</button>;
}
