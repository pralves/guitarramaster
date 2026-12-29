import { reais } from '@gm/core';
import { assinar } from '@/lib/acoes/aluno';
import { liberado } from '@/lib/formatos';
import { sessao } from '@/lib/sessao';
import type { Curso, Trilha } from '@/lib/tipos';
import { Formulario } from './Forms';

/** O Mercado Pago só aceita a assinatura na conta deste e-mail, que pode ser diferente do login no site. */
export async function EmailPagador() {
  const { perfil } = await sessao();
  if (!perfil) return null;
  return <label className="rotulo mb-4 block">E-mail da sua conta no Mercado Pago<input className="campo" type="email" name="email_pagador" required maxLength={254} defaultValue={perfil.email} /><span className="mt-1 block text-xs font-normal text-slate-400">Troque se você usa outro e-mail lá.</span></label>;
}

export function PlanoAnual({ trilha: t, cursos }: { trilha: Trilha; cursos: Curso[] }) {
  const aberto = cursos.some((c) => liberado(c.libera_em));
  return (
    <div className="cartao"><h3 className="text-lg font-bold">Trilha {t.nome}</h3>{t.descricao && <p className="mt-1 text-sm text-slate-300">{t.descricao}</p>}
      <p className="mt-4 text-3xl font-bold">{reais(t.preco_anual_centavos!)}<span className="text-sm font-normal text-slate-400"> por ano</span></p>
      <p className="mt-2 text-sm text-slate-300">Todos os cursos da trilha, os atuais e os que abrirem durante a assinatura. Renova a cada ano até você cancelar.</p>
      {aberto ? <Formulario acao={assinar} className="mt-5"><input type="hidden" name="plano" value="anual" /><input type="hidden" name="trilha_id" value={t.id} /><EmailPagador /><button className="btn">Assinar por ano</button></Formulario> : <p className="mt-5 text-sm font-semibold text-orange-300">As vendas abrem junto com o primeiro curso.</p>}
    </div>
  );
}
