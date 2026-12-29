import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/config';
import { supabaseServidor } from '@/lib/supabase/server';
export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const db = await supabaseServidor();
  const { data } = await db.from('cursos').select('slug,updated_at').eq('status', 'publicado');
  return [...['', '/cursos', '/termos', '/privacidade'].map((p) => ({ url: siteUrl() + p })), ...(data ?? []).map((c) => ({ url: `${siteUrl()}/cursos/${c.slug}`, lastModified: c.updated_at }))];
}
