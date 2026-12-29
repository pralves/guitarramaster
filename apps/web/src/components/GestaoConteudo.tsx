import { Dobra } from './Dobra';
import Link from 'next/link';
import { apagarItem, salvarConteudo } from '@/lib/acoes/secoes';
import { campoDataHora } from '@/lib/formatos';
import { exigirAdmin } from '@/lib/sessao';
import { NOME_TEMA, type ConteudoEditorial } from '@/lib/tipos';
import { EnvioImagem } from './Envios';
import { Formulario } from './Forms';
export const Apagar = ({ tabela, id, texto }: { tabela: string; id: number; texto: string }) => <Formulario acao={apagarItem} confirmar={`${texto}? Esta ação não pode ser desfeita.`}><input type="hidden" name="tabela" value={tabela} /><input type="hidden" name="id" value={id} /><button className="elo text-xs">{texto}</button></Formulario>;
const Form = ({ c, tipo }: { c?: ConteudoEditorial; tipo: 'blog' | 'entrevista' }) => <Formulario acao={salvarConteudo} limparAoSalvar={!c} className="grid gap-4 md:grid-cols-2"><input type="hidden" name="id" value={c?.id ?? ''} /><input type="hidden" name="tipo" value={tipo} />
  <label className="rotulo md:col-span-2">Título *<input className="campo" name="titulo" defaultValue={c?.titulo} required minLength={3} maxLength={160} /></label>
  {tipo === 'blog' ? <label className="rotulo">Tema<select className="campo" name="tema" defaultValue={c?.tema ?? 'guitarra'}>{Object.entries(NOME_TEMA).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label> : <label className="rotulo">Convidado *<input className="campo" name="convidado_nome" defaultValue={c?.convidado_nome ?? ''} required maxLength={120} /></label>}
  <label className="rotulo">Link do YouTube<input className="campo" name="youtube" defaultValue={c?.youtube_id ? `https://youtu.be/${c.youtube_id}` : ''} placeholder="https://youtu.be/..." /></label>
  <label className="rotulo md:col-span-2">Resumo<input className="campo" name="resumo" defaultValue={c?.resumo ?? ''} maxLength={300} /></label>
  <label className="rotulo md:col-span-2">Texto<textarea className="campo" name="corpo" rows={8} defaultValue={c?.corpo ?? ''} maxLength={30000} /><span className="dica block font-normal">Deixe uma linha em branco entre os parágrafos.</span></label>
  {tipo === 'entrevista' && <><label className="rotulo">Minibiografia do convidado<textarea className="campo" name="convidado_bio" rows={3} defaultValue={c?.convidado_bio ?? ''} maxLength={1000} /></label><label className="rotulo">Site ou rede social do convidado<input className="campo" type="url" name="convidado_link" defaultValue={c?.convidado_link ?? ''} placeholder="https://" /></label></>}
  <EnvioImagem nome="imagem_url" valor={c?.imagem_url} rotulo="Imagem de capa" dica="Sem imagem, usamos a capa do vídeo." />
  <label className="rotulo">Publicar a partir de<input className="campo" type="datetime-local" name="publicado_em" defaultValue={campoDataHora(c?.publicado_em ?? null)} /><span className="dica block font-normal">Vazio publica agora.</span></label>
  <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" name="publicado" defaultChecked={c?.publicado ?? true} /> Publicado</label><div className="md:col-span-2"><button className="btn mini">Salvar</button></div></Formulario>;
export async function GestaoConteudo({ tipo }: { tipo: 'blog' | 'entrevista' }) {
  const { db } = await exigirAdmin(), { data } = await db.from('conteudos').select('*').eq('tipo', tipo).order('publicado_em', { ascending: false }), cs = (data ?? []) as ConteudoEditorial[], blog = tipo === 'blog', base = blog ? '/videoblog' : '/entrevistas';
  return <><h1 className="h2">{blog ? 'Videoblog' : 'Entrevistas'}</h1><p className="mt-3 text-slate-300">{blog ? 'Pílulas de teoria musical, música e guitarra. Só o administrador publica.' : 'Conversas com convidados. Só o administrador publica.'}</p><div className="mt-8 space-y-3"><Dobra className="cartao" aberto={!cs.length}><summary className="font-bold text-orange-300">{blog ? 'Nova pílula' : 'Nova entrevista'}</summary><div className="mt-6"><Form tipo={tipo} /></div></Dobra>{cs.map((c) => <details key={c.id} className="cartao"><summary className="font-bold">{c.titulo}<span className="ml-3 text-sm font-normal text-slate-400">{!c.publicado ? 'Rascunho' : new Date(c.publicado_em) > new Date() ? 'Agendado' : 'Publicado'}</span></summary><div className="mt-6 space-y-6"><Form c={c} tipo={tipo} /><div className="flex gap-6"><Link className="elo text-xs" href={`${base}/${c.slug}`}>Ver página</Link><Apagar tabela="conteudos" id={c.id} texto={blog ? 'Excluir pílula' : 'Excluir entrevista'} /></div></div></details>)}</div></>;
}
