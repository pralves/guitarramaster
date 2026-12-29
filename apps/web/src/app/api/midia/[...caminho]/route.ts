import { supabaseServidor } from '@/lib/supabase/server';
/** Gera um endereço temporário. O banco só libera arquivo aprovado, ou o do próprio dono e do administrador. */
export async function GET(_: Request, { params }: { params: Promise<{ caminho: string[] }> }) {
  const db = await supabaseServidor(), { data } = await db.storage.from('comunidade').createSignedUrl((await params).caminho.join('/'), 3600);
  return data ? new Response(null, { status: 302, headers: { Location: data.signedUrl, 'Cache-Control': 'private, max-age=1800' } }) : new Response('Arquivo não encontrado.', { status: 404 });
}
