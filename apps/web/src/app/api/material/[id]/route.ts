import { NextResponse } from 'next/server';
import { supabaseServidor } from '@/lib/supabase/server';
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await supabaseServidor();
  const { data } = await db.from('materiais').select('titulo,caminho').eq('id', Number(id) || 0).eq('tipo', 'arquivo').maybeSingle();
  if (!data?.caminho) return new NextResponse('Material não encontrado ou sem acesso.', { status: 404 });
  const ext = data.caminho.split('.').pop();
  const { data: link } = await db.storage.from('materiais').createSignedUrl(data.caminho, 120, { download: `${data.titulo}.${ext}` });
  return link ? NextResponse.redirect(link.signedUrl) : new NextResponse('Arquivo indisponível.', { status: 404 });
}
