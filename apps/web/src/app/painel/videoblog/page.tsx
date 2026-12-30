import { GestaoConteudo } from '@/components/GestaoConteudo';
export default async function Pagina({ searchParams }: { searchParams: Promise<{ novo?: string }> }) { return <GestaoConteudo tipo="blog" novo={(await searchParams).novo} />; }
