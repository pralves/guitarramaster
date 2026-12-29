import type { Metadata } from 'next';
import Link from 'next/link';
import { BotaoGoogle } from '@/components/BotaoGoogle';
import { CampoNascimento, CamposContato } from '@/components/CamposConta';
import { Pagina } from '@/components/Estrutura';
import { Formulario } from '@/components/Forms';
import { cadastrar } from '@/lib/acoes/auth';
import { destinoSeguro } from '@/lib/form';
import { supabaseServidor } from '@/lib/supabase/server';
export const metadata: Metadata = { title: 'Criar conta' };
export default async function Cadastro({ searchParams }: { searchParams: Promise<{ proximo?: string }> }) {
  const proximo = destinoSeguro((await searchParams).proximo), db = await supabaseServidor();
  const { data } = await db.from('instrumentos').select('nome').eq('ativo', true).order('ordem');
  return <Pagina estreita><h1 className="h2">Criar conta</h1><p className="mt-4 text-slate-300">Com ela você assiste ao minicurso grátis e assina os cursos.</p>
    <div className="mt-8"><BotaoGoogle proximo={proximo} />
      <Formulario acao={cadastrar} className="space-y-4"><input type="hidden" name="proximo" value={proximo} />
        <label className="rotulo">Nome<input className="campo" name="nome" autoComplete="name" required minLength={2} maxLength={120} /></label>
        <CampoNascimento />
        <label className="rotulo">E-mail<input className="campo" name="email" type="email" autoComplete="email" required /></label>
        <label className="rotulo">Senha<input className="campo" name="senha" type="password" autoComplete="new-password" required minLength={8} maxLength={72} /><span className="dica block font-normal">Pelo menos 8 caracteres.</span></label>
        <CamposContato instrumentos={(data ?? []).map((i) => i.nome)} />
        <label className="flex gap-3 text-sm"><input type="checkbox" name="termos" required /> <span>Li e aceito os <Link className="elo" href="/termos" target="_blank">termos de uso</Link> e a <Link className="elo" href="/privacidade" target="_blank">política de privacidade</Link>.</span></label>
        <label className="flex gap-3 text-sm"><input type="checkbox" name="novidades" /> Quero receber novidades por e-mail.</label>
        <button className="btn w-full">Criar conta</button></Formulario>
      <p className="mt-6 text-sm">Já tem conta? <Link className="elo" href={`/entrar?proximo=${encodeURIComponent(proximo)}`}>Entrar</Link></p></div></Pagina>;
}
