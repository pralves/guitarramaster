'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { erroDoBanco, texto, type Estado } from '../form';
import { exigirLogin } from '../sessao';

const id = (f: FormData, n: string) => Number(texto(f, n)) || 0;
const atualizar = () => revalidatePath('/aprender', 'layout');

async function pagamentos(corpo: Record<string, unknown>): Promise<{ url?: string; erro?: string }> {
  const { db } = await exigirLogin();
  const { data, error } = await db.functions.invoke('pagamentos', { body: corpo });
  if (!error) return data;
  if (error instanceof FunctionsHttpError) return error.context.json().catch(() => ({ erro: 'Não foi possível falar com o pagamento.' }));
  return { erro: 'Não foi possível falar com o pagamento. Tente de novo.' };
}
export async function assinar(_: Estado, f: FormData): Promise<Estado> {
  const acao = texto(f, 'plano') === 'anual' ? 'anual' : 'mensal';
  const r = await pagamentos({ acao, curso_id: id(f, 'curso_id'), trilha_id: id(f, 'trilha_id'), email_pagador: texto(f, 'email_pagador') });
  if (!r.url) return { erro: r.erro ?? 'Não foi possível abrir o pagamento.' };
  if (!/^https:\/\/([a-z0-9-]+\.)*mercadopago\.com(\.br)?\//.test(r.url)) return { erro: 'Endereço de pagamento inesperado.' };
  redirect(r.url);
}
export async function cancelarAssinatura(_: Estado, f: FormData): Promise<Estado> {
  const r = await pagamentos({ acao: 'cancelar', assinatura_id: texto(f, 'assinatura_id') });
  if (r.erro) return { erro: r.erro };
  revalidatePath('/conta');
  return { ok: 'Assinatura cancelada. Não haverá novas cobranças.' };
}
export async function marcarAula(f: FormData) {
  const { db, perfil } = await exigirLogin();
  await db.from('progresso').upsert({ user_id: perfil.id, aula_id: id(f, 'aula_id'), concluida: f.get('concluida') === '1' });
  atualizar();
}
export async function perguntar(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirLogin();
  const t = texto(f, 'texto');
  if (t.length < 3) return { erro: 'Escreva sua pergunta.' };
  const { error } = await db.from('perguntas').insert({ aula_id: id(f, 'aula_id'), texto: t.slice(0, 2000) });
  if (error) return { erro: erroDoBanco(error) };
  atualizar();
  return { ok: 'Pergunta enviada ao professor.' };
}
export async function comentar(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirLogin();
  const t = texto(f, 'texto');
  if (t.length < 2) return { erro: 'Escreva seu comentário.' };
  const { error } = await db.from('comentarios').insert({ aula_id: id(f, 'aula_id'), texto: t.slice(0, 1500) });
  if (error) return { erro: erroDoBanco(error) };
  atualizar();
  return { ok: 'Comentário publicado.' };
}
export async function apagarComentario(f: FormData) { const { db } = await exigirLogin(); await db.from('comentarios').delete().eq('id', id(f, 'id')); atualizar(); }
export async function denunciar(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirLogin();
  const { error } = await db.rpc('denunciar_comentario', { p_id: id(f, 'id') });
  return error ? { erro: 'Não foi possível denunciar.' } : { ok: 'Enviado ao administrador.' };
}
export async function avaliar(f: FormData) {
  const { db, perfil } = await exigirLogin();
  const nota = id(f, 'nota');
  if (nota >= 1 && nota <= 5) await db.from('avaliacoes').upsert({ curso_id: id(f, 'curso_id'), user_id: perfil.id, nota, updated_at: new Date().toISOString() });
  atualizar();
}
