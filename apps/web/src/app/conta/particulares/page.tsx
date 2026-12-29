import type { Metadata } from 'next';
import Link from 'next/link';
import { reais } from '@gm/core';
import { Pagina } from '@/components/Estrutura';
import { Formulario } from '@/components/Forms';
import { Titulo } from '@/components/Secoes';
import { comprar, mudarParticular } from '@/lib/acoes/comunidade';
import { dataHora } from '@/lib/formatos';
import { exigirLogin } from '@/lib/sessao';
import { NOME_PARTICULAR, type Particular } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Minhas aulas particulares' };
export default async function MinhasParticulares() {
  const { db, perfil } = await exigirLogin(), { data } = await db.from('particulares').select('*,particulares_sala(zoom_url),pedidos(status)').eq('user_id', perfil.id).order('created_at', { ascending: false }).limit(50);
  const as = (data ?? []) as unknown as (Particular & { particulares_sala: { zoom_url: string } | null; pedidos: { status: string }[] })[];
  return <Pagina><Titulo titulo="Aulas particulares" acao={<Link className="btn" href="/aulas-particulares">Pedir aula</Link>}>Acompanhe seus pedidos, pague e entre na sala do Zoom.</Titulo>
    {as.length ? <ul className="mt-8 space-y-4">{as.map((a) => { const pago = a.pedidos.some((p) => p.status === 'pago'), passou = !!a.inicio && new Date(a.inicio).getTime() < Date.now() - 3 * 3600e3, viva = a.status === 'solicitada' || (a.status === 'confirmada' && !passou);
      return <li key={a.id} className="cartao"><p className="font-bold">{a.inicio && a.status !== 'solicitada' ? dataHora(a.inicio) : a.preferencias}</p><p className="mt-1 text-sm text-slate-300">{NOME_PARTICULAR[a.status]}{a.status === 'confirmada' && a.valor_centavos != null ? `, ${pago ? 'paga' : reais(a.valor_centavos)}` : a.status === 'solicitada' && pago ? ', já paga' : ''}. {a.objetivo}</p>{a.mensagem && <p className="mt-3 border-l-2 border-orange-400 pl-4 text-sm text-slate-200">{a.mensagem}</p>}
        <div className="mt-4 flex flex-wrap items-start gap-4">{a.status === 'confirmada' && !pago && !passou && <Formulario acao={comprar}><input type="hidden" name="tipo" value="particular" /><input type="hidden" name="id" value={a.id} /><button className="btn mini">Pagar aula</button></Formulario>}{a.status === 'confirmada' && pago && !passou && (a.particulares_sala ? <a className="btn mini" href={a.particulares_sala.zoom_url} target="_blank" rel="noreferrer">Entrar no Zoom</a> : <p className="text-sm text-slate-300">O link do Zoom aparece aqui antes da aula.</p>)}
          {viva && !pago && <Formulario acao={mudarParticular} confirmar="Cancelar este pedido de aula?"><input type="hidden" name="id" value={a.id} /><input type="hidden" name="acao" value="cancelar" /><button className="btn2 mini">Cancelar</button></Formulario>}</div>
        {viva && a.status === 'confirmada' && <details className="mt-4"><summary className="elo text-sm">Remarcar</summary><Formulario acao={mudarParticular} className="mt-4 max-w-xl"><input type="hidden" name="id" value={a.id} /><input type="hidden" name="acao" value="remarcar" /><label className="rotulo">Novos dias e horários<input className="campo" name="preferencias" required minLength={3} maxLength={500} /></label><p className="dica">Até 24 horas antes da aula.</p><button className="btn2 mini mt-3">Pedir novo horário</button></Formulario></details>}</li>; })}</ul> : <p className="cartao mt-8 text-slate-300">Você ainda não pediu aulas particulares.</p>}</Pagina>;
}
