import type { Metadata } from 'next';
import { ListaEditorial } from '@/components/Editorial';
export const metadata: Metadata = { title: 'Videoblog' };
export default async function Lista({ searchParams }: { searchParams: Promise<{ tema?: string; p?: string }> }) { const s = await searchParams; return <ListaEditorial tipo="blog" tema={s.tema} p={Math.max(1, Math.floor(Number(s.p)) || 1)} />; }
