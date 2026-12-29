import { excluir, salvarCurriculo, salvarExperiencia } from '@/lib/acoes/comunidade';
import { NIVEIS, NOME_EXPERIENCIA, type Curriculo, type Experiencia } from '@/lib/tipos';
import { BotaoAcao, Formulario } from './Forms';
import { CampoEstado } from './FormsComunidade';
import { EnvioMidia } from './Midia';
export function FormCurriculo({ c, nome, admin }: { c?: Curriculo; nome?: string; admin?: boolean }) {
  return (
    <Formulario acao={salvarCurriculo} className="grid gap-4 md:grid-cols-2">
      {admin && c && <input type="hidden" name="user_id" value={c.user_id} />}
      <label className="rotulo">Nome artístico *<input className="campo" name="nome_artistico" defaultValue={c?.nome_artistico ?? nome} required minLength={2} maxLength={120} /></label>
      <label className="rotulo">Título profissional<input className="campo" name="titulo" defaultValue={c?.titulo ?? ''} placeholder="Guitarrista de blues e professor" maxLength={120} /></label>
      <EnvioMidia nome="foto_path" valor={c?.foto_path} rotulo="Foto" tipo="imagem" />
      <label className="rotulo">Vídeo de apresentação no YouTube<input className="campo" name="youtube" defaultValue={c?.youtube_id ? `https://youtu.be/${c.youtube_id}` : ''} /></label>
      <label className="rotulo md:col-span-2">Sobre você<textarea className="campo" name="bio" rows={5} defaultValue={c?.bio ?? ''} maxLength={3000} /><span className="dica block font-normal">Não coloque telefone nem e-mail. O contato é feito por mensagem dentro do site.</span></label>
      <label className="rotulo">Instrumentos e voz<input className="campo" name="instrumentos" defaultValue={c?.instrumentos.join(', ')} placeholder="Guitarra, Violão, Voz" /></label>
      <label className="rotulo">Estilos<input className="campo" name="estilos" defaultValue={c?.estilos.join(', ')} placeholder="Blues, Jazz, MPB" /></label>
      <label className="rotulo">Nível<select className="campo" name="nivel" defaultValue={c?.nivel ?? ''}><option value="">Escolha</option>{NIVEIS.map((n) => <option key={n}>{n}</option>)}</select></label>
      <label className="rotulo">Interesse<select className="campo" name="interesse" defaultValue={c?.interesse ?? 'ambos'}><option value="ambos">Profissional e amador</option><option value="profissional">Profissional, com cachê</option><option value="amador">Amador</option></select></label>
      <label className="rotulo">Cidade<input className="campo" name="cidade" defaultValue={c?.cidade ?? ''} maxLength={80} /></label>
      <CampoEstado valor={c?.estado} vazio />
      <label className="rotulo">Disponibilidade<input className="campo" name="disponibilidade" defaultValue={c?.disponibilidade ?? ''} placeholder="Noites e fins de semana" maxLength={200} /></label>
      <label className="rotulo">Site ou rede social<input className="campo" type="url" name="link" defaultValue={c?.link ?? ''} placeholder="https://" maxLength={300} /></label>
      <div className="md:col-span-2"><button className="btn mini">{c ? 'Salvar currículo' : 'Criar currículo'}</button></div>
    </Formulario>
  );
}
export function FormExperiencia({ e }: { e?: Experiencia }) {
  return <Formulario acao={salvarExperiencia} limparAoSalvar={!e} className="grid gap-4 md:grid-cols-2"><input type="hidden" name="id" value={e?.id ?? ''} />
    <label className="rotulo">Tipo<select className="campo" name="tipo" defaultValue={e?.tipo ?? 'banda'}>{Object.entries(NOME_EXPERIENCIA).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
    <label className="rotulo">Banda, curso ou trabalho *<input className="campo" name="titulo" defaultValue={e?.titulo} required minLength={2} maxLength={160} /></label>
    <label className="rotulo">Local ou instituição<input className="campo" name="local" defaultValue={e?.local ?? ''} maxLength={160} /></label>
    <div className="grid grid-cols-2 gap-4"><label className="rotulo">Ano inicial<input className="campo" type="number" name="ano_inicio" min={1930} max={2100} defaultValue={e?.ano_inicio ?? ''} /></label><label className="rotulo">Ano final<input className="campo" type="number" name="ano_fim" min={1930} max={2100} defaultValue={e?.ano_fim ?? ''} /></label></div>
    <label className="rotulo md:col-span-2">O que você fez<textarea className="campo" name="descricao" rows={3} defaultValue={e?.descricao ?? ''} maxLength={1000} /></label><div><button className="btn mini">Salvar</button></div></Formulario>;
}
/** Lista editável de experiências, para o dono e para o administrador. */
export const Experiencias = ({ itens, incluir }: { itens: Experiencia[]; incluir: boolean }) => <div className="space-y-3">{itens.map((e) => <details key={e.id} className="cartao"><summary className="font-bold">{e.titulo}<span className="ml-3 text-sm font-normal text-slate-400">{NOME_EXPERIENCIA[e.tipo]}{e.ano_inicio ? `, ${e.ano_inicio}` : ''}</span></summary><div className="mt-6 space-y-5"><FormExperiencia e={e} /><form action={excluir}><input type="hidden" name="tabela" value="experiencias" /><input type="hidden" name="id" value={e.id} /><BotaoAcao confirmar="Excluir esta experiência?">Excluir experiência</BotaoAcao></form></div></details>)}
  {incluir && <details className="cartao"><summary className="font-bold text-orange-300">Nova experiência</summary><div className="mt-6"><FormExperiencia /></div></details>}</div>;
