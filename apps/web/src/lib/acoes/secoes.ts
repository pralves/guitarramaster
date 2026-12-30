'use server';
// Gestão do administrador (e do professor, nas aulas particulares).
import { revalidatePath } from 'next/cache';
import { codigoYoutube, gerarSlug, lerReais } from '@gm/core';
import { erroDoBanco, inteiro, nulo, texto, type Estado } from '../form';
import { deCampoDataHora } from '../formatos';
import { exigirAdmin, exigirEquipe } from '../sessao';

const tudo = () => revalidatePath('/', 'layout');
const id = (f: FormData) => inteiro(f, 'id') ?? 0;
const novoSlug = (t: string) => `${gerarSlug(t) || 'item'}-${Date.now().toString(36).slice(-4)}`;
/** Valor em reais opcional: undefined quando o texto não é um valor válido. */
const reais = (f: FormData, n: string, zero = false) => { const t = texto(f, n); if (!t) return null; if (zero && /^0+([.,]0+)?$/.test(t)) return 0; return lerReais(t) ?? undefined; };

async function gravar(tabela: string, f: FormData, dados: Record<string, unknown>, ok: string): Promise<Estado> {
  const { db } = await exigirAdmin();
  const { error } = id(f) ? await db.from(tabela).update(dados).eq('id', id(f)) : await db.from(tabela).insert('titulo' in dados ? { ...dados, slug: novoSlug(String(dados.titulo)) } : dados);
  if (error) return { erro: error.message.includes('produtos_completo') ? 'Para ligar o produto, informe preço e frete (próprio) ou o link do Mercado Livre (afiliado).' : erroDoBanco(error) };
  tudo();
  return { ok };
}
export async function salvarConteudo(_: Estado, f: FormData): Promise<Estado> {
  const tipo = texto(f, 'tipo') === 'entrevista' ? 'entrevista' : 'blog', yt = texto(f, 'youtube'), codigo = yt ? codigoYoutube(yt) : null;
  if (texto(f, 'titulo').length < 3) return { erro: 'Informe o título.' };
  if (yt && !codigo) return { erro: 'O link do YouTube não foi reconhecido.' };
  if (tipo === 'entrevista' && !texto(f, 'convidado_nome')) return { erro: 'Informe o nome do convidado.' };
  if (!codigo && !texto(f, 'corpo')) return { erro: 'Inclua um vídeo do YouTube ou um texto.' };
  return gravar('conteudos', f, {
    tipo, titulo: texto(f, 'titulo'), resumo: nulo(f, 'resumo'), corpo: nulo(f, 'corpo'), tema: tipo === 'blog' ? texto(f, 'tema') || 'guitarra' : null,
    convidado_nome: nulo(f, 'convidado_nome'), convidado_bio: nulo(f, 'convidado_bio'), convidado_link: nulo(f, 'convidado_link'), imagem_url: nulo(f, 'imagem_url'), youtube_id: codigo,
    publicado: f.get('publicado') === 'on', publicado_em: deCampoDataHora(texto(f, 'publicado_em')) ?? new Date().toISOString(),
  }, tipo === 'entrevista' ? 'Entrevista salva.' : 'Pílula salva.');
}
export async function salvarProduto(_: Estado, f: FormData): Promise<Estado> {
  const tipo = texto(f, 'tipo') === 'afiliado' ? 'afiliado' : 'proprio', preco = reais(f, 'preco'), frete = reais(f, 'frete', true), link = nulo(f, 'link_afiliado');
  if (texto(f, 'titulo').length < 3) return { erro: 'Informe o título.' };
  if (tipo === 'proprio' && (preco === undefined || frete === undefined)) return { erro: 'Escreva os valores assim: 117,00.' };
  if (tipo === 'afiliado' && link && !/^https:\/\/(([a-z0-9-]+\.)*mercadoli(vre|bre)\.com(\.br)?|meli\.la)\//.test(link)) return { erro: 'Cole o link gerado no painel de afiliados do Mercado Livre.' };
  return gravar('produtos', f, {
    tipo, titulo: texto(f, 'titulo'), resumo: nulo(f, 'resumo'), descricao: nulo(f, 'descricao'), categoria: texto(f, 'categoria') || 'Outros', imagem_url: nulo(f, 'imagem_url'), ordem: inteiro(f, 'ordem') ?? 0, ativo: f.get('ativo') === 'on',
    ...(tipo === 'proprio' ? { preco_centavos: preco, frete_centavos: frete, prazo_dias: inteiro(f, 'prazo_dias'), estoque: Math.max(0, inteiro(f, 'estoque') ?? 0), isbn: nulo(f, 'isbn'), link_afiliado: null } : { link_afiliado: link, preco_centavos: null, frete_centavos: null, prazo_dias: null, estoque: 0, isbn: null }),
  }, 'Produto salvo.');
}
export async function salvarWorkshop(_: Estado, f: FormData): Promise<Estado> {
  const preco = reais(f, 'preco', true), inicio = deCampoDataHora(texto(f, 'inicio')), vagas = inteiro(f, 'vagas');
  if (texto(f, 'titulo').length < 3 || !inicio || !texto(f, 'local_nome') || !vagas || vagas < 1) return { erro: 'Informe título, data, local e vagas.' };
  if (preco === undefined) return { erro: 'Escreva o preço assim: 150,00. Para evento gratuito, use 0.' };
  return gravar('workshops', f, { titulo: texto(f, 'titulo'), resumo: nulo(f, 'resumo'), descricao: nulo(f, 'descricao'), imagem_url: nulo(f, 'imagem_url'), inicio, fim: deCampoDataHora(texto(f, 'fim')), local_nome: texto(f, 'local_nome'), endereco: nulo(f, 'endereco'), cidade: texto(f, 'cidade') || 'Rio de Janeiro', vagas, preco_centavos: preco ?? 0, publicado: f.get('publicado') === 'on' }, 'Workshop salvo.');
}
export async function salvarCache(_: Estado, f: FormData): Promise<Estado> {
  const valor = reais(f, 'minimo');
  if (!valor || texto(f, 'servico').length < 3 || !texto(f, 'fonte')) return { erro: 'Informe serviço, valor mínimo e fonte.' };
  return gravar('tabela_cache', f, { servico: texto(f, 'servico'), minimo_centavos: valor, fonte: texto(f, 'fonte'), ordem: inteiro(f, 'ordem') ?? 0, ativo: f.get('ativo') === 'on' }, 'Serviço salvo.');
}
const APAGAVEIS = ['conteudos', 'produtos', 'workshops', 'tabela_cache'];
export async function apagarItem(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirAdmin(), tabela = texto(f, 'tabela');
  if (!APAGAVEIS.includes(tabela)) return { erro: 'Item inválido.' };
  const { error } = await db.from(tabela).delete().eq('id', id(f));
  if (error) return { erro: error.code === '23503' ? 'Este item já tem pedidos ou anúncios ligados a ele. Em vez de excluir, desligue-o.' : erroDoBanco(error) };
  tudo();
  return { ok: 'Excluído.' };
}
export async function salvarPedido(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirAdmin(), status = texto(f, 'status');
  if (!['pendente', 'pago', 'enviado', 'entregue', 'cancelado', 'devolvido'].includes(status)) return { erro: 'Situação inválida.' };
  const { error } = await db.from('pedidos').update({ status, rastreio: nulo(f, 'rastreio') }).eq('id', texto(f, 'id'));
  if (error) return { erro: erroDoBanco(error) };
  tudo();
  return { ok: 'Pedido salvo.' };
}
export async function salvarConfigParticulares(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirAdmin(), valor = reais(f, 'valor'), mensal = reais(f, 'valor_mensal');
  if (valor === undefined || mensal === undefined) return { erro: 'Escreva o valor assim: 120,00.' };
  const { error } = await db.from('config_particulares').update({ aberta: f.get('aberta') === 'on', descricao: nulo(f, 'descricao'), valor_centavos: valor, valor_mensal_centavos: mensal, aulas_mes: inteiro(f, 'aulas_mes') ?? 4, duracao_min: inteiro(f, 'duracao_min') ?? 60 }).eq('id', 1);
  if (error) return { erro: erroDoBanco(error) };
  tudo();
  return { ok: 'Página salva.' };
}
export async function salvarParticular(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirEquipe(), opcao = texto(f, 'opcao'), status = opcao ? 'confirmada' : texto(f, 'status'), valor = texto(f, 'plano') ? 0 : reais(f, 'valor', true), inicio = opcao && !Number.isNaN(Date.parse(opcao)) ? opcao : deCampoDataHora(texto(f, 'inicio')), zoom = texto(f, 'zoom_url');
  if (!['solicitada', 'confirmada', 'realizada', 'recusada', 'cancelada'].includes(status)) return { erro: 'Situação inválida.' };
  if (status === 'confirmada' && (!inicio || valor == null)) return { erro: 'Para confirmar, informe data, horário e valor.' };
  if (valor === undefined) return { erro: 'Escreva o valor assim: 120,00.' };
  if (zoom && !/^https:\/\/([a-z0-9-]+\.)*zoom\.us\//.test(zoom)) return { erro: 'O link precisa ser do zoom.us e começar com https://.' };
  const { error } = await db.from('particulares').update({ status, inicio, duracao_min: inteiro(f, 'duracao_min'), valor_centavos: valor, mensagem: nulo(f, 'mensagem') }).eq('id', id(f));
  if (error) return { erro: erroDoBanco(error) };
  const s = zoom ? await db.from('particulares_sala').upsert({ particular_id: id(f), zoom_url: zoom }) : await db.from('particulares_sala').delete().eq('particular_id', id(f));
  if (s.error) return { erro: erroDoBanco(s.error) };
  tudo();
  return { ok: 'Aula salva.' };
}
export async function criarHorario(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirEquipe(), inicio = texto(f, 'inicio'), fim = texto(f, 'fim'), dias = [...new Set(f.getAll('dia').map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  if (!dias.length) return { erro: 'Marque pelo menos um dia.' };
  if (!/^\d\d:\d\d$/.test(inicio) || !/^\d\d:\d\d$/.test(fim) || fim <= inicio) return { erro: 'O fim precisa ser depois do início.' };
  const { error } = await db.from('disponibilidade').insert(dias.map((dia_semana) => ({ dia_semana, inicio, fim })));
  if (error) return { erro: error.code === '23505' ? 'Já existe um período começando nesse horário em um dos dias.' : erroDoBanco(error) };
  tudo();
  return { ok: 'Período incluído.' };
}
export async function apagarHorario(f: FormData) { const { db } = await exigirEquipe(); await db.from('disponibilidade').delete().eq('id', id(f)); tudo(); }
/** Ordem e destaques da loja. */
export async function mudarVitrine(f: FormData) {
  const { db } = await exigirAdmin(), acao = texto(f, 'acao'), { data } = await db.from('produtos').select('id,ordem,destaque').eq('ativo', true).order('ordem').order('titulo'), l = data ?? [], i = l.findIndex((p) => p.id === id(f)), p = l[i];
  if (!p) return;
  if (acao === 'destaque') { if (p.destaque || l.filter((x) => x.destaque).length < 4) await db.from('produtos').update({ destaque: !p.destaque }).eq('id', p.id); }
  else { const j = acao === 'subir' ? i - 1 : i + 1; if (l[j]) { [l[i], l[j]] = [l[j]!, p]; for (const [n, x] of l.entries()) if (x.ordem !== n + 1) await db.from('produtos').update({ ordem: n + 1 }).eq('id', x.id); } }
  tudo();
}
/** Fila de aprovação de publicações, anúncios e currículos. */
export async function moderar(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirAdmin(), tabela = texto(f, 'tabela'), recusar = texto(f, 'intencao') === 'recusar', motivo = nulo(f, 'motivo');
  if (!['posts', 'anuncios', 'curriculos'].includes(tabela)) return { erro: 'Item inválido.' };
  if (recusar && !motivo) return { erro: 'Escreva o motivo. Quem publicou vai ler.' };
  const { error } = await db.from(tabela).update({ status: recusar ? 'recusado' : 'aprovado', motivo: recusar ? motivo : null, denunciado: false }).eq(tabela === 'curriculos' ? 'user_id' : 'id', texto(f, 'id'));
  if (error) return { erro: erroDoBanco(error) };
  tudo();
  return { ok: recusar ? 'Recusado.' : 'Aprovado e publicado.' };
}
export async function decidirDenuncia(f: FormData) {
  const { db } = await exigirAdmin(), ocultar = texto(f, 'intencao') === 'ocultar';
  if (texto(f, 'tabela') === 'mensagens') await db.from('mensagens').update({ denunciado: false }).eq('id', id(f));
  else await db.from('post_comentarios').update({ denunciado: false, oculto: ocultar }).eq('id', id(f));
  tudo();
}
