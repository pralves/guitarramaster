'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { codigoYoutube, gerarSlug, lerReais } from '@gm/core';
import { erroDoBanco, nulo, texto, type Estado } from '../form';
import { deCampoDataHora } from '../formatos';
import { exigirAdmin, exigirEquipe } from '../sessao';

const id = (f: FormData, n = 'id') => Number(texto(f, n)) || 0;
const num = (f: FormData, n: string) => { const v = Number(texto(f, n)); return texto(f, n) && Number.isInteger(v) && v > 0 ? v : null; };
const tudo = () => revalidatePath('/', 'layout');

export async function salvarCurso(_: Estado, f: FormData): Promise<Estado> {
  const { db, perfil, admin } = await exigirEquipe();
  const cursoId = id(f), titulo = texto(f, 'titulo');
  if (titulo.length < 3) return { erro: 'Informe o título do curso.' };
  const gratuito = f.get('gratuito') === 'on';
  const preco = texto(f, 'preco') ? lerReais(texto(f, 'preco')) : null;
  if (!gratuito && !preco) return { erro: 'Informe o preço mensal, por exemplo 49,00, ou marque o curso como gratuito.' };
  const dados: Record<string, unknown> = {
    titulo, resumo: nulo(f, 'resumo'), descricao: nulo(f, 'descricao'), instrumento_id: num(f, 'instrumento_id'), trilha_id: num(f, 'trilha_id'), nivel: nulo(f, 'nivel'),
    formato: texto(f, 'formato') || 'gravado', professor_nome: texto(f, 'professor_nome') || perfil.nome || 'Alexandre Valladão', inicio: nulo(f, 'inicio'), fim: nulo(f, 'fim'),
    libera_em: deCampoDataHora(texto(f, 'libera_em')), vagas: num(f, 'vagas'), gratuito, preco_mensal_centavos: gratuito ? null : preco, banner_url: nulo(f, 'banner_url'), em_breve: f.get('em_breve') === 'on', ordem: Number(texto(f, 'ordem')) || 0,
  };
  if (admin) dados.professor_id = nulo(f, 'professor_id');
  const pedido = texto(f, 'intencao');
  if (pedido === 'aprovar') dados.status = 'em_aprovacao';
  if (admin && ['publicado', 'encerrado', 'rascunho'].includes(pedido)) { dados.status = pedido; dados.motivo_recusa = null; }
  if (cursoId) {
    const { data, error } = await db.from('cursos').update(dados).eq('id', cursoId).select('id');
    if (error) return { erro: erroDoBanco(error) };
    if (!data.length) return { erro: 'Você não tem permissão para editar este curso.' };
    tudo();
    return { ok: pedido === 'aprovar' ? 'Enviado para aprovação do administrador.' : 'Curso salvo.' };
  }
  const { data, error } = await db.from('cursos').insert({ ...dados, slug: `${gerarSlug(titulo) || 'curso'}-${Date.now().toString(36).slice(-4)}`, professor_id: admin ? dados.professor_id : perfil.id }).select('id').single();
  if (error) return { erro: erroDoBanco(error) };
  tudo();
  redirect(`/painel/cursos/${data.id}`);
}
export async function apagarCurso(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirEquipe();
  const { data, error } = await db.from('cursos').delete().eq('id', id(f)).select('id');
  if (error) return { erro: error.code === '23503' ? 'Este curso já tem assinaturas. Mude a situação para Encerrado.' : erroDoBanco(error) };
  if (!data.length) return { erro: 'Só é possível apagar cursos em rascunho.' };
  tudo();
  redirect('/painel/cursos');
}
export async function salvarAula(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirEquipe();
  const aulaId = id(f), curso_id = id(f, 'curso_id');
  const dados = { titulo: texto(f, 'titulo'), descricao: nulo(f, 'descricao'), ordem: num(f, 'ordem') ?? 1, data_hora: deCampoDataHora(texto(f, 'data_hora')), duracao_min: num(f, 'duracao_min'), amostra: f.get('amostra') === 'on', publicada: f.get('publicada') === 'on' };
  if (dados.titulo.length < 2) return { erro: 'Informe o título da aula.' };
  const yt = texto(f, 'youtube'), codigo = yt ? codigoYoutube(yt) : null;
  if (yt && !codigo) return { erro: 'O link do YouTube não foi reconhecido.' };
  const r = aulaId ? await db.from('aulas').update(dados).eq('id', aulaId).select('id') : await db.from('aulas').insert({ ...dados, curso_id }).select('id');
  if (r.error) return { erro: r.error.code === '23505' ? 'Já existe uma aula com essa ordem.' : erroDoBanco(r.error) };
  const alvo = r.data[0]?.id;
  if (!alvo) return { erro: 'Você não tem permissão para editar esta aula.' };
  const conteudo: Record<string, unknown> = { aula_id: alvo, zoom_url: nulo(f, 'zoom_url'), updated_at: new Date().toISOString() };
  if (codigo) Object.assign(conteudo, { video_provedor: 'youtube', video_id: codigo });
  else if (f.get('remover_video') === 'on') Object.assign(conteudo, { video_provedor: null, video_id: null });
  const c = await db.from('aulas_conteudo').upsert(conteudo);
  if (c.error) return { erro: c.error.code === '23514' ? 'O link do Zoom precisa começar com https:// e ser do zoom.us.' : erroDoBanco(c.error) };
  tudo();
  return { ok: 'Aula salva.' };
}
export async function apagarAula(f: FormData) { const { db } = await exigirEquipe(); await db.from('aulas').delete().eq('id', id(f)); tudo(); }
export async function salvarLink(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirEquipe();
  const { error } = await db.from('materiais').insert({ aula_id: id(f, 'aula_id'), tipo: 'link', titulo: texto(f, 'titulo'), url: texto(f, 'url') });
  if (error) return { erro: error.code === '23514' ? 'Informe um título e um link que comece com https://.' : erroDoBanco(error) };
  tudo();
  return { ok: 'Link adicionado.' };
}
export async function apagarMaterial(f: FormData) {
  const { db } = await exigirEquipe();
  const { data } = await db.from('materiais').delete().eq('id', id(f)).select('caminho');
  const c = data?.[0]?.caminho;
  if (c) await db.storage.from('materiais').remove([c]);
  tudo();
}
export async function responder(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirEquipe();
  const resposta = texto(f, 'resposta');
  if (resposta.length < 2) return { erro: 'Escreva a resposta.' };
  const link = texto(f, 'video'), resposta_video = link ? codigoYoutube(link) : null;
  if (link && !resposta_video) return { erro: 'O link do YouTube não foi reconhecido.' };
  const { data, error } = await db.from('perguntas').update({ resposta_video, resposta: resposta.slice(0, 4000), respondida_em: new Date().toISOString(), visivel_turma: f.get('visivel_turma') === 'on' }).eq('id', id(f)).select('id');
  if (error || !data.length) return { erro: error ? erroDoBanco(error) : 'Você não tem permissão para responder.' };
  tudo();
  return { ok: 'Resposta enviada.' };
}
export async function decidirCurso(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirAdmin();
  const recusar = texto(f, 'intencao') === 'recusar', motivo = nulo(f, 'motivo');
  if (recusar && !motivo) return { erro: 'Escreva o motivo da recusa.' };
  const { error } = await db.from('cursos').update({ status: recusar ? 'recusado' : 'publicado', motivo_recusa: recusar ? motivo : null }).eq('id', id(f));
  if (error) return { erro: erroDoBanco(error) };
  tudo();
  return { ok: recusar ? 'Curso recusado.' : 'Curso publicado.' };
}
export async function decidirComentario(f: FormData) {
  const { db } = await exigirAdmin();
  await db.from('comentarios').update({ denunciado: false, oculto: texto(f, 'intencao') === 'ocultar' }).eq('id', id(f));
  tudo();
}
export async function salvarBanner(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirAdmin();
  const dados = { titulo: texto(f, 'titulo'), subtitulo: nulo(f, 'subtitulo'), imagem_url: texto(f, 'imagem_url'), imagem_mobile_url: nulo(f, 'imagem_mobile_url'), link: nulo(f, 'link'), texto_botao: nulo(f, 'texto_botao'), inicio: deCampoDataHora(texto(f, 'inicio')), fim: deCampoDataHora(texto(f, 'fim')), ordem: Number(texto(f, 'ordem')) || 0, ativo: f.get('ativo') === 'on' };
  if (!dados.imagem_url) return { erro: 'Envie a imagem do banner.' };
  const { error } = id(f) ? await db.from('banners').update(dados).eq('id', id(f)) : await db.from('banners').insert(dados);
  if (error) return { erro: erroDoBanco(error) };
  tudo();
  return { ok: 'Banner salvo.' };
}
export async function apagarBanner(f: FormData) { const { db } = await exigirAdmin(); await db.from('banners').delete().eq('id', id(f)); tudo(); }
export async function salvarUsuario(_: Estado, f: FormData): Promise<Estado> {
  const { db, perfil } = await exigirAdmin();
  const alvo = texto(f, 'id'), papel = texto(f, 'papel');
  if (alvo === perfil.id) return { erro: 'Você não pode alterar o próprio acesso.' };
  if (!['aluno', 'professor', 'admin'].includes(papel)) return { erro: 'Perfil inválido.' };
  const { error } = await db.from('perfis').update({ papel, bloqueado: f.get('bloqueado') === 'on' }).eq('id', alvo);
  if (error) return { erro: erroDoBanco(error) };
  tudo();
  return { ok: 'Acesso salvo.' };
}
export async function salvarInstrumento(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirAdmin();
  const dados = { nome: texto(f, 'nome'), ordem: Number(texto(f, 'ordem')) || 0, ativo: f.get('ativo') === 'on' };
  const { error } = id(f) ? await db.from('instrumentos').update(dados).eq('id', id(f)) : await db.from('instrumentos').insert(dados);
  if (error) return { erro: erroDoBanco(error) };
  tudo();
  return { ok: 'Instrumento salvo.' };
}
export async function salvarTrilha(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirAdmin();
  const nome = texto(f, 'nome'), preco = lerReais(texto(f, 'preco'));
  if (nome.length < 2 || !preco) return { erro: 'Informe o nome e o preço anual, por exemplo 490,00.' };
  const dados = { nome, descricao: nulo(f, 'descricao'), preco_anual_centavos: preco, ordem: Number(texto(f, 'ordem')) || 0, ativa: f.get('ativa') === 'on' };
  const { error } = id(f) ? await db.from('trilhas').update(dados).eq('id', id(f)) : await db.from('trilhas').insert({ ...dados, slug: gerarSlug(nome) });
  if (error) return { erro: erroDoBanco(error) };
  tudo();
  return { ok: 'Trilha salva.' };
}
