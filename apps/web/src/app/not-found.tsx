import Link from 'next/link';
import { Pagina } from '@/components/Estrutura';
export default function NaoEncontrada() { return <Pagina><h1 className="h2">Página não encontrada</h1><p className="mt-5 text-slate-300">O endereço mudou ou não existe mais.</p><Link href="/cursos" className="btn mt-8">Ver os cursos</Link></Pagina>; }
