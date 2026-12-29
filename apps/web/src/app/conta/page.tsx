import type { Metadata } from 'next';
import Link from 'next/link';
import { percentual, reais } from '@gm/core';
import { CamposContato } from '@/components/CamposConta';
import { Pagina } from '@/components/Estrutura';
import { Formulario } from '@/components/Forms';
import { cancelarAssinatura } from '@/lib/acoes/aluno';
import { salvarPerfil } from '@/lib/acoes/auth';
import { EMPRESA } from '@/lib/config';
import { data, dataHora, liberado } from '@/lib/formatos';
import { exigirLogin } from '@/lib/sessao';
import type { Assinatura, Aula, Curso } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Minha área' };
const SITUACAO = { pendente: 'Aguardando pagamento', ativa: 'Ativa', suspensa: 'Suspensa', cancelada: 'Cancelada' };
export default async function Conta({ searchParams }: { searchParams: Promise<{ assinatura?: string }> }) {
  const { db, perfil } = await exigirLogin(), { assinatura } = await searchParams;
  const [{ data: cs }, { data: as }, { data: pr }, { data: ins }] = await Promise.all([
    db.from('cursos').select('*,aulas(*)').in('status', ['publicado', 'encerrado']).order('ordem'),
    db.from('assinaturas').select('*,cursos(titulo),trilhas(nome)').eq('user_id', perfil.id).order('created_at', { ascending: false }),
    db.from('progresso').select('aula_id').eq('concluida', true), db.from('instrumentos').select('nome').eq('ativo', true).order('ordem')]);
  const assinaturas = (as ?? []) as (Assinatura & { cursos: { titulo: string } | null; trilhas: { nome: string } | null })[];
  const vale = assinaturas.filter((a) => a.valido_ate && new Date(a.valido_ate) > new Date() && ['ativa', 'cancelada'].includes(a.status));
  const meus = ((cs ?? []) as (Curso & { aulas: Aula[] })[]).filter((c) => c.gratuito || vale.some((a) => a.curso_id === c.id || (a.trilha_id && a.trilha_id === c.trilha_id)));
  const feitas = new Set((pr ?? []).map((p) => p.aula_id));
  const agenda = meus.flatMap((c) => c.aulas.filter((a) => a.data_hora && new Date(a.data_hora).getTime() > Date.now() - 2 * 3600e3).map((a) => ({ ...a, curso: c }))).sort((a, b) => a.data_hora!.localeCompare(b.data_hora!)).slice(0, 5);
  return (
    <Pagina>
      <h1 className="h2">Olá{perfil.nome ? `, ${perfil.nome.split(' ')[0]}` : ''}</h1>
      {perfil.bloqueado && <p className="mt-5 rounded-xl border border-red-300/40 bg-red-500/10 px-4 py-3">Sua conta está bloqueada. Escreva para {EMPRESA.email}.</p>}
      {assinatura === 'ok' && <p className="mt-5 rounded-xl border border-emerald-300/40 bg-emerald-500/10 px-4 py-3 text-sm">Recebemos seu pedido. O curso é liberado assim que o Mercado Pago confirmar o pagamento, o que costuma levar poucos minutos.</p>}
      <section className="mt-10"><h2 className="titulo text-3xl">Meus cursos</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2">{meus.map((c) => { const tot = c.aulas.length, ok = c.aulas.filter((a) => feitas.has(a.id)).length, prox = [...c.aulas].sort((a, b) => a.ordem - b.ordem).find((a) => !feitas.has(a.id)) ?? c.aulas[0], pc = percentual(ok, tot);
          return <div key={c.id} className="cartao"><h3 className="text-lg font-bold">{c.titulo}</h3><p className="mt-2 text-sm text-slate-300">{ok} de {tot} aulas concluídas</p><div className="mt-3 h-2 rounded-full bg-white/10" role="progressbar" aria-valuenow={pc} aria-valuemin={0} aria-valuemax={100} aria-label={`Progresso em ${c.titulo}`}><div className="h-2 rounded-full bg-orange-400" style={{ width: `${pc}%` }} /></div>
            {liberado(c.libera_em) && prox ? <Link href={`/aprender/${c.slug}/${prox.ordem}`} className="btn mini mt-5">{ok ? 'Continuar' : 'Começar'}</Link> : <p className="mt-5 text-sm font-semibold text-orange-300">Abre em {c.libera_em && data(c.libera_em)}</p>}</div>; })}</div>
        <p className="mt-5"><Link className="elo" href="/cursos">Ver todos os cursos</Link></p></section>
      {agenda.length > 0 && <section className="mt-12"><h2 className="titulo text-3xl">Próximas aulas ao vivo</h2><ul className="mt-5 divide-y divide-white/10 border-y border-white/10">{agenda.map((a) => <li key={a.id} className="flex flex-wrap justify-between gap-3 py-4"><span><b>{a.titulo}</b>, {a.curso.titulo}</span><Link className="elo" href={`/aprender/${a.curso.slug}/${a.ordem}`}>{dataHora(a.data_hora!)}</Link></li>)}</ul></section>}
      <section className="mt-12"><h2 className="titulo text-3xl">Assinaturas</h2>
        {!assinaturas.length && <p className="mt-4 text-slate-300">Você ainda não tem assinaturas.</p>}
        <ul className="mt-5 space-y-4">{assinaturas.map((a) => <li key={a.id} className="cartao flex flex-wrap items-center justify-between gap-4"><div><p className="font-bold">{a.cursos?.titulo ?? `Trilha ${a.trilhas?.nome}`}</p><p className="mt-1 text-sm text-slate-300">{SITUACAO[a.status]}, {reais(a.valor_centavos)} {a.periodicidade === 'anual' ? 'por ano' : 'por mês'}{a.valido_ate ? `. Acesso até ${data(a.valido_ate)}` : ''}</p></div>
          {a.status !== 'cancelada' && <Formulario acao={cancelarAssinatura} confirmar="Cancelar a assinatura? O acesso continua até o fim do período já pago."><input type="hidden" name="assinatura_id" value={a.id} /><button className="btn2 mini">Cancelar</button></Formulario>}</li>)}</ul>
        <p className="mt-4 text-sm text-slate-400">Reembolso em até 7 dias da compra: escreva para {EMPRESA.email}.</p></section>
      <section className="mt-12 max-w-xl"><h2 className="titulo text-3xl">Meus dados</h2>
        <Formulario acao={salvarPerfil} className="mt-5 space-y-4"><label className="rotulo">Nome<input className="campo" name="nome" defaultValue={perfil.nome} required maxLength={120} /></label>
          {perfil.data_nascimento ? <p className="text-sm text-slate-300">Nascimento: {data(perfil.data_nascimento)}. {perfil.email}</p> : <label className="rotulo">Data de nascimento<input className="campo" type="date" name="data_nascimento" /><span className="dica block font-normal">Necessária para comentar nas aulas. Não pode ser mudada depois.</span></label>}
          <CamposContato telefone={perfil.telefone} estado={perfil.estado} instrumento={perfil.instrumento} instrumentos={(ins ?? []).map((i) => i.nome)} />
          <label className="flex gap-3 text-sm"><input type="checkbox" name="novidades" defaultChecked={perfil.aceita_novidades} /> Quero receber novidades por e-mail.</label>
          <button className="btn mini">Salvar</button></Formulario>
        <p className="mt-6 text-sm"><Link className="elo" href="/conta/senha">Mudar a senha</Link></p></section>
    </Pagina>
  );
}
