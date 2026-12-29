import { Dobra } from '@/components/Dobra';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Pagina } from '@/components/Estrutura';
import { BotaoAcao } from '@/components/Forms';
import { FormAnuncio } from '@/components/FormsComunidade';
import { Excluir, Situacao, Titulo } from '@/components/Secoes';
import { pausarAnuncio } from '@/lib/acoes/comunidade';
import { exigirLogin } from '@/lib/sessao';
import { PUBLICACAO_18, type Anuncio, type Cache } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Meus anúncios' };
export default async function MeusAnuncios() {
  const { db, perfil } = await exigirLogin(), [{ data }, { data: cs }, { data: posso }] = await Promise.all([db.from('anuncios').select('*').eq('user_id', perfil.id).order('created_at', { ascending: false }), db.from('tabela_cache').select('*').eq('ativo', true).order('ordem'), db.rpc('posso_interagir')]), as = (data ?? []) as Anuncio[], servicos = (cs ?? []) as Cache[];
  return <Pagina><Titulo titulo="Meus anúncios">Convites para formar banda, procura de músicos e ofertas de show em <Link className="elo" href="/bandas">Bandas e músicos</Link>. Cada inclusão ou edição passa pela aprovação do administrador.</Titulo>
    {!posso ? <p className="cartao mt-8">{PUBLICACAO_18}</p> : <Dobra className="cartao mt-8" aberto={!as.length}><summary className="font-bold text-orange-300">Novo anúncio</summary><div className="mt-6"><FormAnuncio servicos={servicos} /></div></Dobra>}
    <div className="mt-5 space-y-3">{as.map((a) => <details key={a.id} className="cartao"><summary className="font-bold">{a.titulo}<Situacao status={a.status} motivo={a.motivo} pausado={!a.ativo} /></summary><div className="mt-6 space-y-5"><FormAnuncio a={a} servicos={servicos} /><div className="flex gap-6"><Link className="elo text-xs" href={`/bandas/${a.id}`}>Ver página</Link><form action={pausarAnuncio}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="ativo" value={a.ativo ? '0' : '1'} /><BotaoAcao>{a.ativo ? 'Pausar anúncio' : 'Reativar anúncio'}</BotaoAcao></form><Excluir tabela="anuncios" id={a.id} texto="Excluir anúncio" /></div></div></details>)}</div></Pagina>;
}
