import type { Metadata } from 'next';
import { Pagina } from '@/components/Estrutura';
import { Formulario } from '@/components/Forms';
import { novaSenha } from '@/lib/acoes/auth';
import { exigirLogin } from '@/lib/sessao';
export const metadata: Metadata = { title: 'Nova senha' };
export default async function Senha() { await exigirLogin(); return <Pagina estreita><h1 className="h2">Nova senha</h1><Formulario acao={novaSenha} className="mt-8 space-y-4"><label className="rotulo">Nova senha<input className="campo" name="senha" type="password" autoComplete="new-password" required minLength={8} maxLength={72} /></label><button className="btn w-full">Salvar senha</button></Formulario></Pagina>; }
