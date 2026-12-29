import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { siteUrl } from '@/lib/config';
import { destinoSeguro } from '@/lib/form';
import { supabaseServidor } from '@/lib/supabase/server';
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const db = await supabaseServidor();
  const code = p.get('code'), hash = p.get('token_hash');
  let falhou = true;
  if (code) falhou = !!(await db.auth.exchangeCodeForSession(code)).error;
  else if (hash) falhou = !!(await db.auth.verifyOtp({ token_hash: hash, type: (p.get('type') ?? 'email') as EmailOtpType })).error;
  return NextResponse.redirect(new URL(falhou ? '/entrar?erro=link' : destinoSeguro(p.get('proximo')), siteUrl()));
}
