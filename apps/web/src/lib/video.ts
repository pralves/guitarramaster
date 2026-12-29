import 'server-only';
import { createHash } from 'node:crypto';
import type { Conteudo } from './tipos';

const cfg = () => ({ biblioteca: process.env.BUNNY_LIBRARY_ID, chave: process.env.BUNNY_API_KEY, token: process.env.BUNNY_TOKEN_KEY });
export const envioDeVideoAtivo = () => { const c = cfg(); return !!(c.biblioteca && c.chave && c.token); };

/** Endereço do player. No Bunny, o link vale por 6 horas e só é gerado para quem tem acesso à aula. */
export function enderecoDoVideo(c: Conteudo | null): string | null {
  if (!c?.video_id) return null;
  if (c.video_provedor === 'youtube') return `https://www.youtube-nocookie.com/embed/${c.video_id}?rel=0`;
  const { biblioteca, token } = cfg();
  if (!biblioteca || !token) return null;
  const expira = Math.floor(Date.now() / 1000) + 6 * 3600;
  const assinatura = createHash('sha256').update(`${token}${c.video_id}${expira}`).digest('hex');
  return `https://iframe.mediadelivery.net/embed/${biblioteca}/${c.video_id}?token=${assinatura}&expires=${expira}&preload=true`;
}

export async function prepararEnvio(titulo: string) {
  const { biblioteca, chave } = cfg();
  const r = await fetch(`https://video.bunnycdn.com/library/${biblioteca}/videos`, { method: 'POST', headers: { AccessKey: chave!, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: titulo }) });
  if (!r.ok) throw new Error(`Bunny ${r.status}`);
  const { guid } = (await r.json()) as { guid: string };
  const expira = Math.floor(Date.now() / 1000) + 12 * 3600;
  return { videoId: guid, biblioteca: biblioteca!, expira, assinatura: createHash('sha256').update(`${biblioteca}${chave}${expira}${guid}`).digest('hex') };
}
