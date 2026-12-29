'use client';
import { useState } from 'react';
import { reais, reaisCampo } from '@gm/core';
import { salvarAnuncio, salvarPost } from '@/lib/acoes/comunidade';
import { ESTADOS } from '@/lib/formatos';
import { NOME_ANUNCIO, NOME_POST, type Anuncio, type Cache, type Post } from '@/lib/tipos';
import { Formulario } from './Forms';
import { EnvioMidia } from './Midia';

export const CampoEstado = ({ valor, vazio }: { valor?: string | null; vazio?: boolean }) => <label className="rotulo">Estado<select className="campo" name="estado" defaultValue={valor ?? (vazio ? '' : 'RJ')}>{vazio && <option value="">Escolha</option>}{ESTADOS.map((e) => <option key={e}>{e}</option>)}</select></label>;

export function FormPost({ p, instrumentos }: { p?: Post; instrumentos: string[] }) {
  const [tipo, setTipo] = useState<Post['tipo']>(p?.tipo ?? 'video');
  return (
    <Formulario acao={salvarPost} limparAoSalvar={!p} className="grid gap-4 md:grid-cols-2">
      <input type="hidden" name="id" value={p?.id ?? ''} />
      <label className="rotulo">O que você vai publicar<select className="campo" name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as Post['tipo'])}>{Object.entries(NOME_POST).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      <label className="rotulo">Título *<input className="campo" name="titulo" defaultValue={p?.titulo} required minLength={3} maxLength={140} /></label>
      {tipo === 'video' && <><label className="rotulo">Link do YouTube<input className="campo" name="youtube" defaultValue={p?.youtube_id ? `https://youtu.be/${p.youtube_id}` : ''} placeholder="https://youtu.be/..." /><span className="dica block font-normal">Se preencher o link, ele vale no lugar do arquivo.</span></label><EnvioMidia key="v" nome="midia_path" valor={p?.tipo === 'video' ? p.midia_path : null} rotulo="Ou envie o vídeo" tipo="video" /></>}
      {tipo === 'audio' && <EnvioMidia key="a" nome="midia_path" valor={p?.tipo === 'audio' ? p.midia_path : null} rotulo="Áudio *" tipo="audio" />}
      <label className="rotulo md:col-span-2">Texto{tipo === 'texto' ? ' *' : ''}<textarea className="campo" name="texto" rows={tipo === 'texto' ? 8 : 3} defaultValue={p?.texto ?? ''} maxLength={5000} /></label>
      <label className="rotulo">Instrumento<select className="campo" name="instrumento" defaultValue={p?.instrumento ?? ''}><option value="">Nenhum</option>{instrumentos.map((i) => <option key={i}>{i}</option>)}</select></label>
      <label className="rotulo">Estilo<input className="campo" name="estilo" defaultValue={p?.estilo ?? ''} placeholder="Blues" maxLength={60} /></label>
      {!p && <label className="flex gap-3 text-sm md:col-span-2"><input type="checkbox" name="direitos" required /> Tenho direito de publicar este conteúdo e a autorização de quem aparece nele.</label>}
      <div><button className="btn mini">{p ? 'Salvar' : 'Enviar para aprovação'}</button></div>
    </Formulario>
  );
}

export function FormAnuncio({ a, servicos }: { a?: Anuncio; servicos: Cache[] }) {
  const [pro, setPro] = useState(a?.interesse === 'profissional'), [tipo, setTipo] = useState<string>(a?.tipo ?? 'formar_banda');
  const exige = tipo === 'ofereco_show' || tipo === 'procuro_musico';
  return (
    <Formulario acao={salvarAnuncio} limparAoSalvar={!a} className="grid gap-4 md:grid-cols-2">
      <input type="hidden" name="id" value={a?.id ?? ''} />
      <label className="rotulo">O que você quer<select className="campo" name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>{Object.entries(NOME_ANUNCIO).map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      <label className="rotulo">Interesse<select className="campo" name="interesse" value={pro ? 'profissional' : 'amador'} onChange={(e) => setPro(e.target.value === 'profissional')}><option value="amador">Amador, sem cachê</option><option value="profissional">Profissional, com cachê</option></select></label>
      <label className="rotulo md:col-span-2">Título *<input className="campo" name="titulo" defaultValue={a?.titulo} required minLength={5} maxLength={140} placeholder="Banda de blues procura baterista" /></label>
      <label className="rotulo md:col-span-2">Descrição *<textarea className="campo" name="descricao" rows={5} defaultValue={a?.descricao} required minLength={10} maxLength={3000} /><span className="dica block font-normal">Não coloque telefone nem e-mail. O contato é feito por mensagem dentro do site.</span></label>
      <label className="rotulo">Instrumentos<input className="campo" name="instrumentos" defaultValue={a?.instrumentos.join(', ')} placeholder="Bateria, Baixo" /></label>
      <label className="rotulo">Estilos<input className="campo" name="estilos" defaultValue={a?.estilos.join(', ')} placeholder="Blues, Rock" /></label>
      <label className="rotulo">Cidade *<input className="campo" name="cidade" defaultValue={a?.cidade} required maxLength={80} /></label>
      <CampoEstado valor={a?.estado} />
      {pro && <><label className="rotulo">Tipo de serviço{exige ? ' *' : ''}<select className="campo" name="cache_id" defaultValue={a?.cache_id ?? ''} required={exige}><option value="">Escolha</option>{servicos.map((s) => <option key={s.id} value={s.id}>{s.servico}, mínimo {reais(s.minimo_centavos)}</option>)}</select></label>
        <label className="rotulo">Cachê por músico, em reais{exige ? ' *' : ''}<input className="campo" name="valor" inputMode="decimal" defaultValue={a ? reaisCampo(a.valor_centavos) : ''} required={exige} placeholder="860,00" /><span className="dica block font-normal">Não pode ficar abaixo do mínimo da tabela.</span></label>
        <label className="rotulo">Quantidade de músicos<input className="campo" type="number" name="musicos" min={1} max={50} defaultValue={a?.musicos ?? ''} /></label></>}
      <div className="md:col-span-2"><button className="btn mini">{a ? 'Salvar' : 'Enviar para aprovação'}</button></div>
    </Formulario>
  );
}
