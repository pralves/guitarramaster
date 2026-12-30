import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/config';
import { supabaseServidor } from '@/lib/supabase/server';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = await supabaseServidor(), agora = new Date().toISOString();
  const [c, e, p, w, m] = await Promise.all([
    db.from('cursos').select('slug,updated_at').eq('status', 'publicado'), db.from('conteudos').select('tipo,slug,updated_at').eq('publicado', true).lte('publicado_em', agora), db.from('produtos').select('slug,updated_at').eq('ativo', true),
    db.from('workshops').select('slug,updated_at').eq('publicado', true), db.from('curriculos').select('slug,updated_at').eq('status', 'aprovado').limit(1000)]);
  const itens = (base: string, l: { slug: string; updated_at: string }[] | null) => (l ?? []).map((x) => ({ url: `${siteUrl()}${base}/${x.slug}`, lastModified: x.updated_at }));
  return [...['', '/cursos', '/professor', '/depoimentos', '/workshops', '/videoblog', '/entrevistas', '/comunidade', '/bandas', '/musicos', '/loja', '/termos', '/privacidade'].map((x) => ({ url: siteUrl() + x })),
    ...itens('/cursos', c.data), ...itens('/videoblog', (e.data ?? []).filter((x) => x.tipo === 'blog')), ...itens('/entrevistas', (e.data ?? []).filter((x) => x.tipo === 'entrevista')), ...itens('/loja', p.data), ...itens('/workshops', w.data), ...itens('/musicos', m.data)];
}
