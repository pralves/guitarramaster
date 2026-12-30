import type { Metadata } from 'next';
import Link from 'next/link';
import { Chamada, Faixa, Heroi } from '@/components/Blocos';
import { Depoimentos } from '@/components/Depoimentos';
export const metadata: Metadata = { title: 'Depoimentos', description: 'Frejat, Fernando Magalhães, Otávio Rocha e outros músicos falam das aulas de Alexandre Valladão.' };
export default function PaginaDepoimentos() {
  return <main><Heroi titulo={<>Músicos que <span className="text-orange-400">aprenderam com ele</span></>} motivo="microfone" acoes={<Link className="btn" href="/cursos">Ver os cursos</Link>}>Frejat, Fernando Magalhães, Otávio Rocha e outros músicos contam, com as próprias palavras, o que mudou no jeito de tocar.</Heroi>
    <Faixa clara titulo="Assista aos depoimentos"><Depoimentos /></Faixa><Chamada titulo="O próximo pode ser o seu" texto="Comece pelo minicurso e descubra o método na prática." href="/cursos/minicurso" botao="Começar grátis" /></main>;
}
