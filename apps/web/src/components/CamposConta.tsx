'use client';
import { useState } from 'react';
import { precisaResponsavel } from '@gm/core';
import { ESTADOS } from '@/lib/formatos';
export function CampoNascimento() {
  const [d, setD] = useState('');
  const menor = /^(19|20)\d{2}-\d{2}-\d{2}$/.test(d) && precisaResponsavel(d);
  return <><label className="rotulo">Data de nascimento de quem vai estudar<input className="campo" type="date" name="data_nascimento" required value={d} onChange={(e) => setD(e.target.value)} /></label>
    {menor && <div className="cartao space-y-4"><p className="text-sm text-slate-200">Até 16 anos, a conta é criada pelo responsável, com o e-mail dele. O aluno assiste às aulas e fala com o professor; a troca com outros alunos fica fechada.</p>
      <label className="rotulo">Nome do responsável<input className="campo" name="responsavel_nome" required maxLength={120} /></label>
      <label className="flex gap-3 text-sm"><input type="checkbox" name="responsavel_ciente" required /> Sou o responsável legal e autorizo o cadastro.</label></div>}</>;
}
export function CamposContato({ telefone, estado, instrumento, instrumentos }: { telefone?: string | null; estado?: string | null; instrumento?: string | null; instrumentos: string[] }) {
  return <div className="grid gap-4 sm:grid-cols-2"><label className="rotulo sm:col-span-2">Telefone (opcional)<input className="campo" name="telefone" type="tel" autoComplete="tel" maxLength={30} defaultValue={telefone ?? ''} /></label>
    <label className="rotulo">Estado<select className="campo" name="estado" defaultValue={estado ?? ''}><option value="">Escolha</option>{ESTADOS.map((e) => <option key={e}>{e}</option>)}</select></label>
    <label className="rotulo">Instrumento<select className="campo" name="instrumento" defaultValue={instrumento ?? ''}><option value="">Escolha</option>{instrumentos.map((e) => <option key={e}>{e}</option>)}</select></label></div>;
}
