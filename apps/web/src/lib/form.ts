import type { z } from 'zod';
export type Estado = { erro?: string; ok?: string } | undefined;
export const texto = (f: FormData, n: string) => String(f.get(n) ?? '').trim();
export const nulo = (f: FormData, n: string) => texto(f, n) || null;
export const primeiroErro = (e: z.ZodError) => e.issues[0]?.message ?? 'Confira os campos.';
export function destinoSeguro(p: string | null | undefined, padrao = '/conta') {
  return !p || !p.startsWith('/') || p.startsWith('//') || p.includes('\\') ? padrao : p;
}
export const erroDoBanco = (e: { message: string; code?: string }) => {
  if (e.code === '23505') return 'Já existe um item com esses dados.';
  if (e.code === '23503') return 'Este item está em uso e não pode ser apagado.';
  if (e.code === '23514') return 'Algum campo está fora do formato aceito. Confira links, datas e tamanhos.';
  if (e.code === '42501') return 'Você não tem permissão para isso.';
  if (e.code === 'P0001') return e.message;
  console.error(e);
  return 'Não foi possível salvar agora. Tente de novo.';
};
export const inteiro = (f: FormData, n: string) => { const t = texto(f, n), v = Number(t); return t && Number.isInteger(v) ? v : null; };
/** "Blues, Rock, blues" vira ['Blues', 'Rock']. */
export function lista(f: FormData, n: string, max = 10) {
  const vistos = new Set<string>();
  return texto(f, n).split(',').map((x) => x.trim().slice(0, 40)).filter((x) => x && !vistos.has(x.toLowerCase()) && vistos.add(x.toLowerCase())).slice(0, max);
}
