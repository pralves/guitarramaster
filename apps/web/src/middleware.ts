import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/config';

const RESTRITAS = ['/conta', '/painel', '/aprender'];

export async function middleware(request: NextRequest) {
  let resposta = NextResponse.next({ request });
  const db = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        lista.forEach(({ name, value }) => request.cookies.set(name, value));
        resposta = NextResponse.next({ request });
        lista.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await db.auth.getUser();
  const caminho = request.nextUrl.pathname;
  if (!user && RESTRITAS.some((a) => caminho === a || caminho.startsWith(`${a}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = '/entrar';
    url.search = `?proximo=${encodeURIComponent(caminho + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return resposta;
}
export const config = { matcher: ['/((?!_next/static|_next/image|images/|icon.png|api/health|robots.txt|sitemap.xml).*)'] };
