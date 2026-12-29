import type { Metadata } from 'next';
import Link from 'next/link';
import { Pagina } from '@/components/Estrutura';
import { CartaoPost, Filtro, Grade, Paginas, Titulo, Vazio } from '@/components/Secoes';
import { supabaseServidor } from '@/lib/supabase/server';
import { NOME_POST, type Post } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Comunidade', description: 'Vídeos, áudios e textos dos associados do Guitarra Master.' };
const N = 12;
export default async function Comunidade({ searchParams }: { searchParams: Promise<{ tipo?: string; instrumento?: string; p?: string }> }) {
  const s = await searchParams, p = Math.max(1, Math.floor(Number(s.p)) || 1), tipo = s.tipo && s.tipo in NOME_POST ? s.tipo : undefined, db = await supabaseServidor();
  let q = db.from('posts').select('*').eq('status', 'aprovado').order('created_at', { ascending: false }).range((p - 1) * N, p * N); if (tipo) q = q.eq('tipo', tipo); if (s.instrumento) q = q.eq('instrumento', s.instrumento);
  const [{ data, error }, { data: ins }] = await Promise.all([q, db.from('instrumentos').select('nome').eq('ativo', true).order('ordem')]); if (error) throw new Error(error.message);
  const posts = (data ?? []) as Post[];
  return <Pagina><Titulo titulo="Comunidade" acao={<Link className="btn" href="/conta/publicacoes">Publicar</Link>}>O palco dos associados: mostre seu som em vídeo, áudio ou texto e ouça quem também está tocando.</Titulo>
    <form className="mt-8 flex flex-wrap items-end gap-4"><Filtro nome="tipo" rotulo="Tipo" valor={tipo} opcoes={Object.entries(NOME_POST)} /><Filtro nome="instrumento" rotulo="Instrumento" valor={s.instrumento} opcoes={(ins ?? []).map((i) => [i.nome, i.nome])} /><button className="btn2 mini mb-0.5">Filtrar</button></form>
    {posts.length ? <Grade>{posts.slice(0, N).map((x) => <CartaoPost key={x.id} p={x} />)}</Grade> : <Vazio>{tipo || s.instrumento ? 'Nenhuma publicação com esses filtros.' : <>Ainda não há publicações. <Link className="elo" href="/conta/publicacoes">Seja a primeira pessoa a publicar</Link>.</>}</Vazio>}
    <Paginas p={p} mais={posts.length > N} query={{ tipo, instrumento: s.instrumento }} base="/comunidade" /></Pagina>;
}
