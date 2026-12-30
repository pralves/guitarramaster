'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { precisaResponsavel } from '@gm/core';
import { siteUrl } from '../config';
import { destinoSeguro, erroDoBanco, nulo, primeiroErro, texto, type Estado } from '../form';
import { exigirLogin } from '../sessao';
import { supabaseServidor } from '../supabase/server';

const traduzir = (msg: string) => {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'E-mail ou senha incorretos.';
  if (m.includes('not confirmed')) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.';
  if (m.includes('already')) return 'Este e-mail já tem conta. Entre ou recupere a senha.';
  if (m.includes('rate limit') || m.includes('security purposes')) return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  if (m.includes('password')) return 'Escolha uma senha mais forte, com pelo menos 8 caracteres.';
  return 'Não foi possível concluir agora. Tente novamente.';
};

export async function entrar(_: Estado, f: FormData): Promise<Estado> {
  const db = await supabaseServidor();
  const { error } = await db.auth.signInWithPassword({ email: texto(f, 'email'), password: String(f.get('senha') ?? '') });
  if (error) return { erro: traduzir(error.message) };
  const destino = destinoSeguro(texto(f, 'proximo'));
  // Quem administra ou ensina entra direto na área de gestão.
  if (destino === '/conta') { const { data: { user } } = await db.auth.getUser(), { data: p } = await db.from('perfis').select('papel').eq('id', user?.id ?? '').maybeSingle(); if (p && p.papel !== 'aluno') redirect('/painel'); }
  redirect(destino);
}

const nascimento = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Informe a data de nascimento.').refine((d) => d > '1900-01-01' && new Date(d) < new Date(), 'Confira a data de nascimento.');
const cadastroSchema = z.object({
  nome: z.string().min(2, 'Informe seu nome.').max(120, 'Nome muito longo.'),
  email: z.string().email('Confira o e-mail.'),
  senha: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres.').max(72, 'Senha muito longa.'),
  data_nascimento: nascimento,
  termos: z.literal('on', { errorMap: () => ({ message: 'Aceite os termos de uso para criar a conta.' }) }),
});

export async function cadastrar(_: Estado, f: FormData): Promise<Estado> {
  const d = cadastroSchema.safeParse({ nome: texto(f, 'nome'), email: texto(f, 'email'), senha: String(f.get('senha') ?? ''), data_nascimento: texto(f, 'data_nascimento'), termos: f.get('termos') });
  if (!d.success) return { erro: primeiroErro(d.error) };
  const responsavel = texto(f, 'responsavel_nome');
  if (precisaResponsavel(d.data.data_nascimento) && (responsavel.length < 3 || f.get('responsavel_ciente') !== 'on'))
    return { erro: 'Até 16 anos, o cadastro é feito pelo responsável: informe o nome dele e marque a autorização.' };
  const db = await supabaseServidor();
  const { data, error } = await db.auth.signUp({
    email: d.data.email, password: d.data.senha,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/callback?proximo=${encodeURIComponent(destinoSeguro(texto(f, 'proximo')))}`,
      data: { nome: d.data.nome, data_nascimento: d.data.data_nascimento, responsavel_nome: responsavel, telefone: texto(f, 'telefone'), estado: texto(f, 'estado'), instrumento: texto(f, 'instrumento'), aceita_novidades: String(f.get('novidades') === 'on'), aceite_termos: 'true' },
    },
  });
  if (error) return { erro: traduzir(error.message) };
  if (data.session) redirect(destinoSeguro(texto(f, 'proximo')));
  return { ok: `Enviamos um link para ${d.data.email}. Abra o e-mail para ativar sua conta.` };
}

export async function entrarComGoogle(f: FormData) {
  const db = await supabaseServidor();
  const { data, error } = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${siteUrl()}/auth/callback?proximo=${encodeURIComponent(destinoSeguro(texto(f, 'proximo')))}`, queryParams: { prompt: 'select_account' } } });
  if (error || !data.url) redirect('/entrar?erro=google');
  redirect(data.url);
}
export async function recuperar(_: Estado, f: FormData): Promise<Estado> {
  const db = await supabaseServidor();
  await db.auth.resetPasswordForEmail(texto(f, 'email'), { redirectTo: `${siteUrl()}/auth/callback?proximo=/conta/senha` });
  return { ok: 'Se houver conta com esse e-mail, você receberá um link para criar nova senha.' };
}
export async function novaSenha(_: Estado, f: FormData): Promise<Estado> {
  const { db } = await exigirLogin();
  const senha = String(f.get('senha') ?? '');
  if (senha.length < 8) return { erro: 'A senha precisa ter pelo menos 8 caracteres.' };
  const { error } = await db.auth.updateUser({ password: senha });
  return error ? { erro: traduzir(error.message) } : { ok: 'Senha atualizada.' };
}
export async function sair() {
  const db = await supabaseServidor();
  await db.auth.signOut();
  redirect('/');
}
export async function salvarPerfil(_: Estado, f: FormData): Promise<Estado> {
  const { db, perfil } = await exigirLogin();
  const nome = texto(f, 'nome');
  if (nome.length < 2) return { erro: 'Informe seu nome.' };
  const nasc = perfil.data_nascimento ?? nulo(f, 'data_nascimento');
  if (!perfil.data_nascimento && nasc) {
    const ok = nascimento.safeParse(nasc);
    if (!ok.success) return { erro: primeiroErro(ok.error) };
  }
  const { error } = await db.from('perfis').update({ nome, telefone: nulo(f, 'telefone'), estado: nulo(f, 'estado'), instrumento: nulo(f, 'instrumento'), data_nascimento: nasc, aceita_novidades: f.get('novidades') === 'on' }).eq('id', perfil.id);
  return error ? { erro: erroDoBanco(error) } : { ok: 'Dados salvos.' };
}
export async function querNovidades(): Promise<Estado> {
  const { db, perfil } = await exigirLogin(), { error } = await db.from('perfis').update({ aceita_novidades: true }).eq('id', perfil.id);
  if (error) return { erro: erroDoBanco(error) };
  revalidatePath('/', 'layout');
  return { ok: 'Aviso ligado. Você pode desligar em Minha área.' };
}
