import { reaisCampo } from '@gm/core';
import { salvarCurso } from '@/lib/acoes/painel';
import { campoDataHora } from '@/lib/formatos';
import { NOME_FORMATO, NOME_STATUS, type Curso, type Instrumento, type Trilha } from '@/lib/tipos';
import { EnvioImagem } from './Envios';
import { Formulario } from './Forms';
export function FormCurso({ c, instrumentos, trilhas, professores, admin }: { c?: Curso; instrumentos: Instrumento[]; trilhas: Trilha[]; professores: { id: string; nome: string; email: string }[]; admin: boolean }) {
  return (
    <Formulario acao={salvarCurso} className="mt-6 grid gap-4 md:grid-cols-2">
      <input type="hidden" name="id" value={c?.id ?? ''} />
      <label className="rotulo md:col-span-2">Título *<input className="campo" name="titulo" defaultValue={c?.titulo} required minLength={3} maxLength={140} /></label>
      <label className="rotulo md:col-span-2">Resumo<input className="campo" name="resumo" defaultValue={c?.resumo ?? ''} maxLength={300} /></label>
      <label className="rotulo md:col-span-2">Descrição<textarea className="campo" name="descricao" rows={5} defaultValue={c?.descricao ?? ''} maxLength={8000} /></label>
      <label className="rotulo">Instrumento<select className="campo" name="instrumento_id" defaultValue={c?.instrumento_id ?? ''}><option value="">Escolha</option>{instrumentos.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}</select></label>
      <label className="rotulo">Formato<select className="campo" name="formato" defaultValue={c?.formato ?? 'gravado'}>{Object.entries(NOME_FORMATO).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      <label className="rotulo">Trilha do plano anual<select className="campo" name="trilha_id" defaultValue={c?.trilha_id ?? ''}><option value="">Nenhuma</option>{trilhas.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}</select></label>
      <label className="rotulo">Nível<input className="campo" name="nivel" defaultValue={c?.nivel ?? ''} maxLength={80} /></label>
      <label className="rotulo">Preço mensal, em reais<input className="campo" name="preco" inputMode="decimal" placeholder="49,00" defaultValue={c ? reaisCampo(c.preco_mensal_centavos) : '49,00'} /><span className="dica block font-normal">Vale para novas assinaturas.</span></label>
      <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" name="gratuito" defaultChecked={c?.gratuito} /> Curso gratuito</label>
      <label className="rotulo">Início<input className="campo" type="date" name="inicio" defaultValue={c?.inicio ?? ''} /></label>
      <label className="rotulo">Fim<input className="campo" type="date" name="fim" defaultValue={c?.fim ?? ''} /></label>
      <label className="rotulo">Liberar a partir de<input className="campo" type="datetime-local" name="libera_em" defaultValue={campoDataHora(c?.libera_em ?? null)} /><span className="dica block font-normal">Horário de Brasília. Vazio libera ao publicar.</span></label>
      <label className="rotulo">Vagas<input className="campo" type="number" min={1} name="vagas" defaultValue={c?.vagas ?? ''} /></label>
      <label className="rotulo">Nome do professor<input className="campo" name="professor_nome" defaultValue={c?.professor_nome ?? 'Alexandre Valladão'} maxLength={120} /></label>
      {admin && <label className="rotulo">Conta do professor<select className="campo" name="professor_id" defaultValue={c?.professor_id ?? ''}><option value="">Sem conta ligada</option>{professores.map((p) => <option key={p.id} value={p.id}>{p.nome || p.email}</option>)}</select></label>}
      <label className="rotulo">Ordem na lista<input className="campo" type="number" name="ordem" defaultValue={c?.ordem ?? 0} /></label>
      {admin && <label className="flex items-center gap-3 text-sm font-semibold md:col-span-2"><input type="checkbox" name="em_breve" defaultChecked={c?.em_breve} /> Mostrar no calendário de próximos cursos, mesmo em rascunho</label>}
      <div className="md:col-span-2"><EnvioImagem nome="banner_url" valor={c?.banner_url} rotulo="Imagem de divulgação" dica="Aparece no cartão do curso. Recomendado: 1280 x 720." /></div>
      <div className="flex flex-wrap items-center gap-3 md:col-span-2"><button className="btn mini" name="intencao" value="salvar">Salvar</button>
        {admin ? <>{c?.status !== 'publicado' && <button className="btn2 mini" name="intencao" value="publicado">Salvar e publicar</button>}{c?.status === 'publicado' && <><button className="btn2 mini" name="intencao" value="rascunho">Tirar do ar</button><button className="btn2 mini" name="intencao" value="encerrado">Encerrar vendas</button></>}</> : c?.status !== 'publicado' && c?.status !== 'encerrado' && <button className="btn2 mini" name="intencao" value="aprovar">Enviar para aprovação</button>}
        {c && <span className="selo">{NOME_STATUS[c.status]}</span>}</div>
      {c?.status === 'recusado' && c.motivo_recusa && <p className="text-sm text-orange-200 md:col-span-2">Motivo da recusa: {c.motivo_recusa}</p>}
    </Formulario>
  );
}
