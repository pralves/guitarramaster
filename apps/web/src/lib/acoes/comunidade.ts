'use server';
// O que o associado faz. As regras de quem pode o quê estão no banco (RLS).
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { codigoYoutube, gerarSlug, lerReais } from '@gm/core';
import { erroDoBanco, inteiro, lista, nulo, texto, type Estado } from '../form';
import { dataHora } from '../formatos';
import { exigirLogin } from '../sessao';
import { PUBLICACAO_18 } from '../tipos';

const tudo = () => revalidatePath('/', 'layout');
const id = (f: FormData) => inteiro(f, 'id') ?? 0;
type Erro = { message: string; code?: string };
const erro = (e: Erro): Estado => ({ erro: e.code === '42501' ? PUBLICACAO_18 : erroDoBanco(e) });
const aviso = (admin: boolean) => (admin ? 'Salvo.' : 'Salvo. Aparece no site depois da aprovação do administrador.');

export async function salvarPost(_: Estado, f: FormData): Promise<Estado> {
  const { db, perfil } = await exigirLogin(), tipo = texto(f, 'tipo'), yt = tipo === 'video' ? texto(f, 'youtube') : '', codigo = yt ? codigoYoutube(yt) : null, midia = tipo === 'texto' || codigo ? null : nulo(f, 'midia_path');
  if (!['video', 'audio', 'texto'].includes(tipo)) return { erro: 'Escolha o tipo.' };
  if (texto(f, 'titulo').length < 3) return { erro: 'Informe o título.' };
  if (yt && !codigo) return { erro: 'O link do YouTube não foi reconhecido.' };
  if (tipo === 'video' && !codigo && !midia) return { erro: 'Envie o vídeo ou cole um link do YouTube.' };
  if (tipo === 'audio' && !midia) return { erro: 'Envie o arquivo de áudio.' };
  if (tipo === 'texto' && texto(f, 'texto').length < 10) return { erro: 'Escreva pelo menos 10 letras.' };
  if (!id(f) && f.get('direitos') !== 'on') return { erro: 'Confirme que você tem direito de publicar este conteúdo.' };
  const dados = { tipo, titulo: texto(f, 'titulo'), texto: nulo(f, 'texto'), instrumento: nulo(f, 'instrumento'), estilo: nulo(f, 'estilo'), youtube_id: codigo, midia_path: midia };
  const antes = id(f) ? (await db.from('posts').select('midia_path').eq('id', id(f)).maybeSingle()).data?.midia_path : null;
  const { data, error } = id(f) ? await db.from('posts').update(dados).eq('id', id(f)).select('id') : await db.from('posts').insert({ ...dados, direitos: true }).select('id');
  if (error) return erro(error);
  if (!data.length) return { erro: PUBLICACAO_18 };
  if (antes && antes !== midia) await db.storage.from('comunidade').remove([antes]);
  tudo();
  return { ok: aviso(perfil.papel === 'admin') };
}
export async function salvarAnuncio(_: Estado, f: FormData): Promise<Estado> {
  const { db, perfil } = await exigirLogin(), pro = texto(f, 'interesse') === 'profissional', valor = pro && texto(f, 'valor') ? lerReais(texto(f, 'valor')) : null;
  if (texto(f, 'titulo').length < 5 || texto(f, 'descricao').length < 10) return { erro: 'Escreva um título e uma descrição.' };
  if (!texto(f, 'cidade') || !texto(f, 'estado')) return { erro: 'Informe cidade e estado.' };
  if (pro && texto(f, 'valor') && !valor) return { erro: 'Escreva o cachê assim: 860,00.' };
  const dados = { tipo: texto(f, 'tipo'), titulo: texto(f, 'titulo'), descricao: texto(f, 'descricao'), instrumentos: lista(f, 'instrumentos'), estilos: lista(f, 'estilos', 15), cidade: texto(f, 'cidade'), estado: texto(f, 'estado'), interesse: pro ? 'profissional' : 'amador', cache_id: pro && valor ? inteiro(f, 'cache_id') : null, musicos: inteiro(f, 'musicos'), valor_centavos: valor };
  const { data, error } = id(f) ? await db.from('anuncios').update(dados).eq('id', id(f)).select('id') : await db.from('anuncios').insert(dados).select('id');
  if (error) return erro(error);
  if (!data.length) return { erro: PUBLICACAO_18 };
  tudo();
  return { ok: aviso(perfil.papel === 'admin') };
}
export async function pausarAnuncio(f: FormData) { const { db } = await exigirLogin(); await db.from('anuncios').update({ ativo: texto(f, 'ativo') === '1' }).eq('id', id(f)); tudo(); }
export async function salvarCurriculo(_: Estado, f: FormData): Promise<Estado> {
  const { db, perfil } = await exigirLogin(), nome = texto(f, 'nome_artistico'), yt = texto(f, 'youtube'), codigo = yt ? codigoYoutube(yt) : null;
  // O administrador pode editar o currículo de outra pessoa; o banco confere.
  const alvo = perfil.papel === 'admin' && texto(f, 'user_id') ? texto(f, 'user_id') : perfil.id;
  if (nome.length < 2) return { erro: 'Informe o nome artístico.' };
  if (yt && !codigo) return { erro: 'O link do YouTube não foi reconhecido.' };
  const dados = { nome_artistico: nome, foto_path: nulo(f, 'foto_path'), titulo: nulo(f, 'titulo'), cidade: nulo(f, 'cidade'), estado: nulo(f, 'estado'), bio: nulo(f, 'bio'), instrumentos: lista(f, 'instrumentos'), estilos: lista(f, 'estilos', 15), nivel: nulo(f, 'nivel'), interesse: texto(f, 'interesse') || 'ambos', disponibilidade: nulo(f, 'disponibilidade'), youtube_id: codigo, link: nulo(f, 'link') };
  const antes = (await db.from('curriculos').select('foto_path').eq('user_id', alvo).maybeSingle()).data;
  const { data, error } = antes ? await db.from('curriculos').update(dados).eq('user_id', alvo).select('user_id') : await db.from('curriculos').insert({ ...dados, slug: `${gerarSlug(nome) || 'musico'}-${Date.now().toString(36).slice(-4)}` }).select('user_id');
  if (error) return erro(error);
  if (!data.length) return { erro: PUBLICACAO_18 };
  if (antes?.foto_path && antes.foto_path !== dados.foto_path) await db.storage.from('comunidade').remove([antes.foto_path]);
  tudo();
  return { ok: aviso(perfil.papel === 'admin') };
}
export async function salvarExperiencia(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirLogin();
  if (texto(f, 'titulo').length < 2) return { erro: 'Informe o nome da banda, curso ou trabalho.' };
  const dados = { tipo: texto(f, 'tipo'), titulo: texto(f, 'titulo'), local: nulo(f, 'local'), ano_inicio: inteiro(f, 'ano_inicio'), ano_fim: inteiro(f, 'ano_fim'), descricao: nulo(f, 'descricao') };
  const { error } = id(f) ? await db.from('experiencias').update(dados).eq('id', id(f)) : await db.from('experiencias').insert(dados);
  if (error) return error.code === '23503' ? { erro: 'Salve primeiro os dados do currículo.' } : erro(error);
  tudo();
  return { ok: 'Experiência salva.' };
}
/** Excluir: o dono apaga o que é seu; o administrador apaga qualquer um. */
export async function excluir(f: FormData) {
  const { db } = await exigirLogin(), tabela = texto(f, 'tabela'), alvo = texto(f, 'id');
  if (tabela === 'posts') { const { data } = await db.from('posts').delete().eq('id', alvo).select('midia_path'); const c = data?.[0]?.midia_path; if (c) await db.storage.from('comunidade').remove([c]); }
  else if (tabela === 'curriculos') { const { data } = await db.from('curriculos').delete().eq('user_id', alvo).select('foto_path'); const c = data?.[0]?.foto_path; if (c) await db.storage.from('comunidade').remove([c]); }
  else if (['anuncios', 'experiencias', 'post_comentarios'].includes(tabela)) await db.from(tabela).delete().eq('id', alvo);
  tudo();
  const volta = texto(f, 'volta');
  if (volta.startsWith('/') && !volta.startsWith('//')) redirect(volta);
}
export async function curtir(f: FormData) {
  const { db, perfil } = await exigirLogin(), post_id = id(f);
  if (texto(f, 'curtido') === '1') await db.from('curtidas').delete().eq('post_id', post_id).eq('user_id', perfil.id);
  else await db.from('curtidas').insert({ post_id });
  tudo();
}
export async function comentarPost(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirLogin();
  if (texto(f, 'texto').length < 2) return { erro: 'Escreva seu comentário.' };
  const { error } = await db.from('post_comentarios').insert({ post_id: id(f), texto: texto(f, 'texto').slice(0, 1000) });
  if (error) return erro(error);
  tudo();
  return { ok: 'Comentário publicado.' };
}
export async function denunciarItem(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirLogin(), { error } = await db.rpc('denunciar', { p_tipo: texto(f, 'tipo'), p_id: texto(f, 'id') });
  return error ? { erro: 'Não foi possível denunciar.' } : { ok: 'Enviado ao administrador.' };
}
export async function escrever(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirLogin(), { error } = await db.rpc('enviar_mensagem', { p_para: texto(f, 'para'), p_texto: texto(f, 'texto'), p_anuncio: inteiro(f, 'anuncio_id') });
  if (error) return { erro: erroDoBanco(error) };
  tudo();
  return { ok: 'Mensagem enviada. A resposta chega em Minha área, Mensagens.' };
}
export async function bloquearPessoa(f: FormData) {
  const { db, perfil } = await exigirLogin(), alvo = texto(f, 'pessoa');
  if (texto(f, 'bloqueada') === '1') await db.from('bloqueios').delete().eq('user_id', perfil.id).eq('bloqueado_id', alvo);
  else await db.from('bloqueios').insert({ bloqueado_id: alvo });
  tudo();
}

// ---------- compras avulsas ----------
async function pagar(db: Awaited<ReturnType<typeof exigirLogin>>['db'], pedido: string): Promise<Estado> {
  const { data, error } = await db.functions.invoke('pagamentos', { body: { acao: 'pedido', pedido_id: pedido } });
  const r = (error ? await (error.context as Response | undefined)?.json?.().catch(() => null) : data) as { url?: string; erro?: string } | null;
  if (!r?.url) return { erro: r?.erro ?? 'Não foi possível abrir o pagamento. Tente de novo.' };
  if (!/^https:\/\/([a-z0-9-]+\.)*mercadopago\.com(\.br)?\//.test(r.url)) return { erro: 'Endereço de pagamento inesperado.' };
  redirect(r.url);
}
export async function comprar(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirLogin(), tipo = texto(f, 'tipo');
  const endereco = tipo === 'produto' ? Object.fromEntries(['nome', 'telefone', 'cep', 'rua', 'numero', 'complemento', 'bairro', 'cidade', 'uf'].map((k) => [k, texto(f, k)])) : null;
  const { data, error } = await db.rpc('criar_pedido', { p_tipo: tipo, p_ref: id(f), p_quantidade: inteiro(f, 'quantidade') ?? 1, p_endereco: endereco });
  if (error) return { erro: erroDoBanco(error) };
  tudo();
  const { data: p } = await db.from('pedidos').select('status').eq('id', data).maybeSingle();
  if (p?.status === 'pago') redirect('/conta/pedidos?situacao=ok');
  return pagar(db, String(data));
}
export async function pagarPedido(_: Estado, f: FormData): Promise<Estado> { const { db } = await exigirLogin(); return pagar(db, texto(f, 'id')); }
export async function pedirParticular(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirLogin(), opcoes = f.getAll('opcoes').map(String).filter((x) => !Number.isNaN(Date.parse(x))).slice(0, 3), livre = texto(f, 'preferencias');
  if (texto(f, 'objetivo').length < 5) return { erro: 'Conte o que você quer trabalhar na aula.' };
  if (!opcoes.length && livre.length < 3) return { erro: 'Marque um horário ou escreva os dias que prefere.' };
  const preferencias = [opcoes.map(dataHora).join('; '), livre].filter(Boolean).join('. ').slice(0, 500);
  const { error } = await db.from('particulares').insert({ instrumento: nulo(f, 'instrumento'), objetivo: texto(f, 'objetivo'), preferencias, opcoes, modalidade: texto(f, 'modalidade') === 'mensal' ? 'mensal' : 'avulsa' });
  if (error) return { erro: error.code === '42501' ? 'Os pedidos de aula particular estão fechados no momento.' : erroDoBanco(error) };
  tudo();
  return { ok: 'Pedido enviado. O professor responde em Minha área, Aulas particulares.' };
}
export async function mudarParticular(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirLogin(), acao = texto(f, 'acao'), { error } = await db.rpc('mudar_particular', { p_id: id(f), p_acao: acao, p_preferencias: texto(f, 'preferencias') });
  if (error) return { erro: erroDoBanco(error) };
  tudo();
  return { ok: acao === 'cancelar' ? 'Aula cancelada.' : 'Novo horário pedido ao professor.' };
}
