import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { supabaseServidor } from './supabase/server';
import type { Perfil } from './tipos';

export const sessao = cache(async () => {
  const db = await supabaseServidor();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return { db, perfil: null };
  const { data } = await db.from('perfis').select('*').eq('id', user.id).maybeSingle();
  return { db, perfil: data as Perfil | null };
});
export async function exigirLogin() {
  const s = await sessao();
  if (!s.perfil) redirect('/entrar');
  return { db: s.db, perfil: s.perfil };
}
export async function exigirEquipe() {
  const s = await exigirLogin();
  if (s.perfil.bloqueado || s.perfil.papel === 'aluno') redirect('/conta');
  return { ...s, admin: s.perfil.papel === 'admin' };
}
export async function exigirAdmin() {
  const s = await exigirEquipe();
  if (!s.admin) redirect('/painel');
  return s;
}
