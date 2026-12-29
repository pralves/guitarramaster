import { metaEditorial, PaginaEditorial } from '@/components/Editorial';
type P = { params: Promise<{ slug: string }> };
export const generateMetadata = async ({ params }: P) => metaEditorial('entrevista', (await params).slug);
export default async function Item({ params }: P) { return <PaginaEditorial tipo="entrevista" slug={(await params).slug} />; }
