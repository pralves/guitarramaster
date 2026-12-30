import Link from 'next/link';
import { Dobra } from '@/components/Dobra';
import { Cabeca, Estado, Linha } from '@/components/Painel';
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
export default async function Banners({ searchParams }: { searchParams: Promise<{ novo?: string }> }) {
  const { db } = await exigirAdmin(), { novo } = await searchParams, { data } = await db.from('banners').select('*').order('ordem'), bs = (data ?? []) as Banner[];
  return <><Cabeca titulo="Banners" acao={<Link className="btn2 mini" href="/">Ver no site</Link>}>Aparecem no carrossel do topo da página inicial, em 100% da largura.</Cabeca><div className="mt-8 space-y-3">{bs.map((b) => <Linha key={b.id} img={b.imagem_url} motivo="palco" titulo={b.titulo} info={b.link ? `Leva para ${b.link}` : 'Sem link'} estado={<Estado tom={b.ativo ? 'ok' : 'neutro'}>{b.ativo ? 'Ligado' : 'Desligado'}</Estado>}><Form b={b} /><form action={apagarBanner}><input type="hidden" name="id" value={b.id} /><BotaoAcao confirmar="Apagar este banner?">Apagar banner</BotaoAcao></form></Linha>)}<Dobra key={`n${novo ?? ''}`} className="cartao" aberto={!!novo}><summary className="font-bold text-orange-300">Novo banner</summary><div className="mt-6"><Form key={bs.length} /></div></Dobra></div></>;
}
