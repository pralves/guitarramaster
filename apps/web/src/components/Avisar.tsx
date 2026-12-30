import Link from 'next/link';
import { querNovidades } from '@/lib/acoes/auth';
import { sessao } from '@/lib/sessao';
import { Formulario } from './Forms';
/** Liga o aviso por e-mail de quem tem conta; quem não tem, cria. */
export async function Avisar() {
  const { perfil } = await sessao();
  if (!perfil) return <><Link href="/cadastro" className="btn">Criar conta e receber avisos</Link><Link href="/entrar" className="btn2">Já tenho conta</Link></>;
  return perfil.aceita_novidades ? <p className="font-semibold text-emerald-200">Seu aviso está ligado.</p> : <Formulario acao={querNovidades}><button className="btn">Quero ser avisado</button></Formulario>;
}
