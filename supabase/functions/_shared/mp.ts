// Regras puras do Mercado Pago, sem dependência do Deno (testadas em packages/core).
export type Periodicidade = 'mensal' | 'anual';
export const CARENCIA_DIAS = 3;

/** Fim do acesso pago: 1 mês ou 1 ano após a cobrança, mais 3 dias de carência para a renovação. */
export function calcularValidade(cobradoEm: Date, periodicidade: Periodicidade): Date {
  const meses = periodicidade === 'anual' ? 12 : 1;
  const f = new Date(cobradoEm);
  const dia = f.getUTCDate();
  f.setUTCDate(1);
  f.setUTCMonth(f.getUTCMonth() + meses);
  const ultimo = new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth() + 1, 0)).getUTCDate();
  f.setUTCDate(Math.min(dia, ultimo));
  f.setUTCDate(f.getUTCDate() + CARENCIA_DIAS);
  return f;
}

async function hmac(segredo: string, texto: string) {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey('raw', enc.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(texto)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Confere o cabeçalho x-signature ("ts=...,v1=...") enviado pelo Mercado Pago. */
export async function assinaturaValida(p: { segredo: string; cabecalho: string | null; requestId: string | null; dataId: string | null }): Promise<boolean> {
  if (!p.segredo || !p.cabecalho) return false;
  const partes = Object.fromEntries(p.cabecalho.split(',').map((x) => x.trim().split('=', 2) as [string, string]));
  if (!partes.ts || !partes.v1) return false;
  const texto = (p.dataId ? `id:${p.dataId.toLowerCase()};` : '') + (p.requestId ? `request-id:${p.requestId};` : '') + `ts:${partes.ts};`;
  const certo = await hmac(p.segredo, texto);
  if (certo.length !== partes.v1.length) return false;
  let dif = 0;
  for (let i = 0; i < certo.length; i++) dif |= certo.charCodeAt(i) ^ partes.v1.charCodeAt(i);
  return dif === 0;
}

export type SituacaoMp = 'ativa' | 'suspensa' | 'cancelada' | 'pendente';
export const situacaoDaAssinatura = (statusMp: string): SituacaoMp =>
  ({ authorized: 'ativa', paused: 'suspensa', cancelled: 'cancelada' } as Record<string, SituacaoMp>)[statusMp] ?? 'pendente';

export const DEVOLVIDO = ['refunded', 'charged_back'];
/** O pagamento devolvido é o que sustenta o acesso atual? A devolução de um mês antigo não corta o mês em curso. */
export const devolucaoEncerraAcesso = (validoAte: string | null, cobradoEm: Date, periodicidade: Periodicidade): boolean =>
  !!validoAte && new Date(validoAte) <= calcularValidade(cobradoEm, periodicidade);
