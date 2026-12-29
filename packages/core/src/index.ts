/** "49,00" ou "1.234,56" → centavos. Devolve null se não for um valor válido. */
export function lerReais(texto: string): number | null {
  const t = texto.trim().replace(/^R\$\s*/, '');
  if (!/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(t)) return null;
  const centavos = Math.round(Number(t.replace(/\./g, '').replace(',', '.')) * 100);
  return centavos > 0 ? centavos : null;
}
export const reais = (centavos: number) => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/\u00a0/g, ' ');
export const reaisCampo = (centavos: number | null) => (centavos == null ? '' : (centavos / 100).toFixed(2).replace('.', ','));

export const gerarSlug = (texto: string) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

/** Até 16 anos, o cadastro precisa do responsável. */
export function precisaResponsavel(nascimento: string, hoje = new Date()): boolean {
  const [a = 0, m = 1, d = 1] = nascimento.split('-').map(Number);
  let idade = hoje.getFullYear() - a;
  if (hoje.getMonth() + 1 < m || (hoje.getMonth() + 1 === m && hoje.getDate() < d)) idade--;
  return idade <= 16;
}

/** Aceita link ou código do YouTube e devolve só o código. */
export function codigoYoutube(texto: string): string | null {
  const t = texto.trim();
  const m = t.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/) ?? t.match(/^([A-Za-z0-9_-]{11})$/);
  return m?.[1] ?? null;
}
export const percentual = (feitas: number, total: number) => (total > 0 ? Math.min(100, Math.round((feitas / total) * 100)) : 0);
