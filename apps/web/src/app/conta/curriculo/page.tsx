import type { Metadata } from 'next';
import Link from 'next/link';
import { Pagina } from '@/components/Estrutura';
import { Experiencias, FormCurriculo } from '@/components/FormCurriculo';
import { Excluir, Situacao, Titulo } from '@/components/Secoes';
import { exigirLogin } from '@/lib/sessao';
import { PUBLICACAO_18, type Curriculo, type Experiencia } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Currículo musical' };
export default async function MeuCurriculo() {
  const { db, perfil } = await exigirLogin(), [{ data }, { data: es }, { data: posso }] = await Promise.all([db.from('curriculos').select('*').eq('user_id', perfil.id).maybeSingle(), db.from('experiencias').select('*').eq('user_id', perfil.id).order('ano_inicio', { ascending: false, nullsFirst: false }), db.rpc('posso_interagir')]), c = (data ?? undefined) as Curriculo | undefined;
  return <Pagina><Titulo titulo="Currículo musical">Sua história na música: bandas, shows, gravações, estudos e o que você procura agora. Fica público em Bandas e músicos depois da aprovação do administrador, e cada mudança passa por uma nova aprovação.</Titulo>
    {!posso ? <p className="cartao mt-8">{PUBLICACAO_18}</p> : <><section className="cartao mt-8">{c && <p className="mb-6 font-bold">Situação:<Situacao status={c.status} motivo={c.motivo} /></p>}<FormCurriculo c={c} nome={perfil.nome} />{c && <div className="mt-6 flex gap-6"><Link className="elo text-xs" href={`/musicos/${c.slug}`}>Ver página</Link><Excluir tabela="curriculos" id={c.user_id} texto="Excluir currículo" /></div>}</section>
      {c && <section className="mt-10"><h2 className="titulo mb-5 text-3xl">Experiência</h2><Experiencias itens={(es ?? []) as Experiencia[]} incluir /></section>}</>}</Pagina>;
}
