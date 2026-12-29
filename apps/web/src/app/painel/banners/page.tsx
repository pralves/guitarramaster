import { EnvioImagem } from '@/components/Envios';
import { BotaoAcao, Formulario } from '@/components/Forms';
import { apagarBanner, salvarBanner } from '@/lib/acoes/painel';
import { campoDataHora } from '@/lib/formatos';
import { exigirAdmin } from '@/lib/sessao';
import type { Banner } from '@/lib/tipos';
const Form = ({ b }: { b?: Banner }) => <Formulario acao={salvarBanner} className="grid gap-4 md:grid-cols-2"><input type="hidden" name="id" value={b?.id ?? ''} />
  <label className="rotulo">Título *<input className="campo" name="titulo" defaultValue={b?.titulo} required minLength={2} maxLength={120} /></label><label className="rotulo">Frase de apoio<input className="campo" name="subtitulo" defaultValue={b?.subtitulo ?? ''} maxLength={240} /></label>
  <EnvioImagem nome="imagem_url" valor={b?.imagem_url} rotulo="Imagem para computador" obrigatoria dica="Recomendado: 1920 x 800." /><EnvioImagem nome="imagem_mobile_url" valor={b?.imagem_mobile_url} rotulo="Imagem para celular" dica="Recomendado: 1080 x 1080." />
  <label className="rotulo">Link<input className="campo" name="link" placeholder="/cursos/..." defaultValue={b?.link ?? ''} /></label><label className="rotulo">Texto do botão<input className="campo" name="texto_botao" defaultValue={b?.texto_botao ?? ''} maxLength={40} /></label>
  <label className="rotulo">Mostrar a partir de<input className="campo" type="datetime-local" name="inicio" defaultValue={campoDataHora(b?.inicio ?? null)} /></label><label className="rotulo">Até<input className="campo" type="datetime-local" name="fim" defaultValue={campoDataHora(b?.fim ?? null)} /></label>
  <label className="rotulo">Ordem<input className="campo" type="number" name="ordem" defaultValue={b?.ordem ?? 0} /></label><label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" name="ativo" defaultChecked={b?.ativo ?? true} /> Ativo</label><div><button className="btn mini">Salvar</button></div></Formulario>;
export default async function Banners() {
  const { db } = await exigirAdmin(), { data } = await db.from('banners').select('*').order('ordem'), bs = (data ?? []) as Banner[];
  return <><h1 className="h2">Banners</h1><p className="mt-3 text-slate-300">Aparecem no carrossel do topo da página inicial, em 100% da largura.</p><div className="mt-8 space-y-3">{bs.map((b) => <details key={b.id} className="cartao"><summary className="font-bold">{b.titulo}{!b.ativo && <span className="ml-3 text-sm font-normal text-slate-400">desligado</span>}</summary><div className="mt-6 space-y-6"><Form b={b} /><form action={apagarBanner}><input type="hidden" name="id" value={b.id} /><BotaoAcao confirmar="Apagar este banner?">Apagar banner</BotaoAcao></form></div></details>)}<details className="cartao"><summary className="font-bold text-orange-300">Novo banner</summary><div className="mt-6"><Form key={bs.length} /></div></details></div></>;
}
