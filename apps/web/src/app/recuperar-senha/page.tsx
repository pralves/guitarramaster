import type { Metadata } from 'next';
import { Pagina } from '@/components/Estrutura';
import { Formulario } from '@/components/Forms';
import { recuperar } from '@/lib/acoes/auth';
export const metadata: Metadata = { title: 'Recuperar senha' };
export default function Recuperar() { return <Pagina estreita><h1 className="h2">Recuperar senha</h1><Formulario acao={recuperar} className="mt-8 space-y-4"><label className="rotulo">E-mail da conta<input className="campo" name="email" type="email" required /></label><button className="btn w-full">Enviar link</button></Formulario></Pagina>; }
