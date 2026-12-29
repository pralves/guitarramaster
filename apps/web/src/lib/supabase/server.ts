import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { SUPABASE_KEY, SUPABASE_URL } from '../config';

/** Cliente com a sessão da pessoa logada. Respeita as permissões do banco. */
export async function supabaseServidor() {
  const c = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => c.getAll(),
      setAll: (lista) => { try { lista.forEach(({ name, value, options }) => c.set(name, value, options)); } catch { /* o middleware renova a sessão */ } },
    },
  });
}
