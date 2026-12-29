import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoGoogle } from '@/components/BotaoGoogle';
import { Pagina } from '@/components/Estrutura';
import { Formulario } from '@/components/Forms';
import { entrar } from '@/lib/acoes/auth';
import { destinoSeguro } from '@/lib/form';
export const metadata: Metadata = { title: 'Entrar' };
const ERROS: Record<string, string> = { link: 'Este link expirou ou já foi usado. Entre com sua senha ou peça outro.', google: 'Não foi possível entrar com o Google. Tente de novo.' };
export default async function Entrar({ searchParams }: { searchParams: Promise<{ proximo?: string; erro?: string }> }) {
  const p = await searchParams, proximo = destinoSeguro(p.proximo);
  return <Pagina estreita><h1 className="h2">Entrar</h1>{p.erro && <p className="mt-5 rounded-xl border border-red-300/40 bg-red-500/10 px-4 py-3 text-sm">{ERROS[p.erro] ?? 'Tente de novo.'}</p>}
    <div className="mt-8"><BotaoGoogle proximo={proximo} />
      <Formulario acao={entrar} className="space-y-4"><input type="hidden" name="proximo" value={proximo} />
        <label className="rotulo">E-mail<input className="campo" name="email" type="email" autoComplete="email" required /></label>
        <label className="rotulo">Senha<input className="campo" name="senha" type="password" autoComplete="current-password" required /></label>
        <button className="btn w-full">Entrar</button></Formulario>
      <p className="mt-6 flex flex-wrap justify-between gap-3 text-sm"><Link className="elo" href={`/cadastro?proximo=${encodeURIComponent(proximo)}`}>Criar conta</Link><Link className="elo" href="/recuperar-senha">Esqueci a senha</Link></p></div></Pagina>;
}
