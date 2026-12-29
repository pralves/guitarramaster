'use client';
import { useState } from 'react';
import { reaisCampo } from '@gm/core';
import { salvarProduto } from '@/lib/acoes/secoes';
import type { Produto } from '@/lib/tipos';
import { EnvioImagem } from './Envios';
import { Formulario } from './Forms';
export function FormProduto({ p }: { p?: Produto }) {
  const [tipo, setTipo] = useState<Produto['tipo']>(p?.tipo ?? 'afiliado');
  return <Formulario acao={salvarProduto} limparAoSalvar={!p} className="grid gap-4 md:grid-cols-2"><input type="hidden" name="id" value={p?.id ?? ''} />
    <label className="rotulo">Quem vende<select className="campo" name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as Produto['tipo'])}><option value="afiliado">Mercado Livre (afiliado)</option><option value="proprio">Guitarra Master (produto próprio)</option></select></label>
    <label className="rotulo">Categoria<input className="campo" name="categoria" defaultValue={p?.categoria ?? 'Acessórios'} maxLength={60} /></label>
    <label className="rotulo md:col-span-2">Título *<input className="campo" name="titulo" defaultValue={p?.titulo} required minLength={3} maxLength={160} /></label>
    <label className="rotulo md:col-span-2">Resumo<input className="campo" name="resumo" defaultValue={p?.resumo ?? ''} maxLength={300} /></label>
    <label className="rotulo md:col-span-2">Descrição<textarea className="campo" name="descricao" rows={5} defaultValue={p?.descricao ?? ''} maxLength={8000} /></label>
    {tipo === 'afiliado' ? <label className="rotulo md:col-span-2">Link de afiliado *<input className="campo" name="link_afiliado" type="url" defaultValue={p?.link_afiliado ?? ''} placeholder="https://mercadolivre.com/sec/..." /><span className="dica block font-normal">Gere no painel de afiliados do Mercado Livre e cole sem alterar. O preço não aparece no site, porque muda lá.</span></label>
      : <><label className="rotulo">Preço, em reais<input className="campo" name="preco" inputMode="decimal" defaultValue={reaisCampo(p?.preco_centavos ?? null)} placeholder="117,00" /></label><label className="rotulo">Frete fixo para o Brasil, em reais<input className="campo" name="frete" inputMode="decimal" defaultValue={p?.frete_centavos === 0 ? '0' : reaisCampo(p?.frete_centavos ?? null)} placeholder="25,00" /><span className="dica block font-normal">Use 0 para frete grátis.</span></label>
        <label className="rotulo">Estoque<input className="campo" type="number" min={0} name="estoque" defaultValue={p?.estoque ?? 0} /></label><label className="rotulo">Prazo de entrega, em dias<input className="campo" type="number" min={1} max={60} name="prazo_dias" defaultValue={p?.prazo_dias ?? 7} /></label><label className="rotulo">ISBN, se for livro<input className="campo" name="isbn" defaultValue={p?.isbn ?? ''} maxLength={20} /></label></>}
    <EnvioImagem nome="imagem_url" valor={p?.imagem_url} rotulo="Foto do produto" dica="Recomendado: quadrada, 1000 x 1000." />
    <label className="rotulo">Ordem na lista<input className="campo" type="number" name="ordem" defaultValue={p?.ordem ?? 0} /></label><label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" name="ativo" defaultChecked={p?.ativo ?? true} /> Mostrar na loja</label><div className="md:col-span-2"><button className="btn mini">Salvar</button></div></Formulario>;
}
