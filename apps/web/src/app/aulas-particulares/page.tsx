import type { Metadata } from 'next';
import Link from 'next/link';
import { reais } from '@gm/core';
import { Pagina } from '@/components/Estrutura';
import { Formulario } from '@/components/Forms';
import { pedirParticular } from '@/lib/acoes/comunidade';
import { sessao } from '@/lib/sessao';
import type { ConfigParticulares } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Aulas particulares', description: 'Aulas individuais de guitarra, on-line e ao vivo pelo Zoom, com Alexandre Valladão.' };
export default async function AulasParticulares() {
  const { db, perfil } = await sessao(), [{ data }, { data: ins }] = await Promise.all([db.from('config_particulares').select('*').maybeSingle(), db.from('instrumentos').select('nome').eq('ativo', true).order('ordem')]), c = data as ConfigParticulares | null;
  return <Pagina><div className="grid gap-12 lg:grid-cols-2"><div><h1 className="h2">Aulas particulares</h1><p className="mt-5 whitespace-pre-line text-lg leading-relaxed text-slate-200">{c?.descricao}</p><p className="mt-6 text-3xl font-bold">{c?.valor_centavos ? <>{reais(c.valor_centavos)}<span className="text-base font-normal text-slate-400"> por aula de {c.duracao_min} minutos</span></> : <span className="text-lg font-semibold text-slate-200">O valor é combinado com o professor antes da confirmação.</span>}</p>
      <ol className="mt-8 list-decimal space-y-3 pl-5 text-slate-300"><li>Conte seu objetivo e os horários que prefere.</li><li>O professor confirma data, horário e valor.</li><li>Você paga pelo site e recebe o link do Zoom.</li></ol><p className="mt-6 text-sm text-slate-400">Para remarcar, avise com até 24 horas de antecedência.</p></div>
    <div className="cartao self-start">{!c?.aberta ? <p>Os pedidos de aula particular estão fechados no momento.</p> : !perfil ? <><p className="text-lg font-bold">Entre para pedir sua aula</p><Link href="/entrar?proximo=/aulas-particulares" className="btn mt-5">Entrar</Link><p className="mt-4 text-sm"><Link className="elo" href="/cadastro?proximo=/aulas-particulares">Criar conta</Link></p></> : <><h2 className="text-lg font-bold">Peça sua aula</h2><Formulario acao={pedirParticular} limparAoSalvar className="mt-5 space-y-4"><label className="rotulo">Instrumento<select className="campo" name="instrumento" defaultValue={perfil.instrumento ?? 'Guitarra'}>{(ins ?? []).map((i) => <option key={i.nome}>{i.nome}</option>)}</select></label><label className="rotulo">O que você quer trabalhar *<textarea className="campo" name="objetivo" rows={4} required minLength={5} maxLength={1500} /></label><label className="rotulo">Dias e horários que prefere *<input className="campo" name="preferencias" required minLength={3} maxLength={500} placeholder="Terças e quintas, depois das 19h" /></label><button className="btn">Pedir aula</button></Formulario><p className="mt-5 text-sm"><Link className="elo" href="/conta/particulares">Ver meus pedidos de aula</Link></p></>}</div></div></Pagina>;
}
