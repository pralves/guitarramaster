import type { Metadata } from 'next';
import Link from 'next/link';
import { Pagina } from '@/components/Estrutura';
import { CartaoAnuncio, CartaoMusico, Filtro, Grade, Paginas, Titulo, Vazio } from '@/components/Secoes';
import { ESTADOS } from '@/lib/formatos';
import { supabaseServidor } from '@/lib/supabase/server';
import { NOME_ANUNCIO, type Anuncio, type Curriculo } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Bandas e músicos', description: 'Forme sua banda, encontre músicos, ofereça shows e publique seu currículo musical.' };
const N = 12;
export default async function Bandas({ searchParams }: { searchParams: Promise<{ tipo?: string; estado?: string; interesse?: string; p?: string }> }) {
  const s = await searchParams, p = Math.max(1, Math.floor(Number(s.p)) || 1), tipo = s.tipo && s.tipo in NOME_ANUNCIO ? s.tipo : undefined, estado = ESTADOS.find((e) => e === s.estado), interesse = ['amador', 'profissional'].find((i) => i === s.interesse), db = await supabaseServidor();
  let q = db.from('anuncios').select('*').eq('status', 'aprovado').eq('ativo', true).order('created_at', { ascending: false }).range((p - 1) * N, p * N); if (tipo) q = q.eq('tipo', tipo); if (estado) q = q.eq('estado', estado); if (interesse) q = q.eq('interesse', interesse);
  const [{ data, error }, { data: ms }] = await Promise.all([q, db.from('curriculos').select('*').eq('status', 'aprovado').order('updated_at', { ascending: false }).limit(6)]); if (error) throw new Error(error.message);
  const as = (data ?? []) as Anuncio[], musicos = (ms ?? []) as Curriculo[];
  return <Pagina><Titulo titulo="Bandas e músicos" acao={<div className="flex flex-wrap gap-3"><Link className="btn" href="/conta/bandas">Anunciar</Link><Link className="btn2" href="/conta/curriculo">Criar meu currículo</Link></div>}>Monte sua banda, encontre quem falta, ofereça seu show e mostre sua história em um currículo musical.</Titulo>
    <form className="mt-8 flex flex-wrap items-end gap-4"><Filtro nome="tipo" rotulo="Anúncio" valor={tipo} opcoes={Object.entries(NOME_ANUNCIO)} /><Filtro nome="interesse" rotulo="Interesse" valor={interesse} opcoes={[['amador', 'Amador'], ['profissional', 'Profissional']]} /><Filtro nome="estado" rotulo="Estado" valor={estado} opcoes={ESTADOS.map((e) => [e, e])} /><button className="btn2 mini mb-0.5">Filtrar</button></form>
    {as.length ? <Grade>{as.slice(0, N).map((a) => <CartaoAnuncio key={a.id} a={a} />)}</Grade> : <Vazio>{tipo || estado || interesse ? 'Nenhum anúncio com esses filtros.' : <>Ainda não há anúncios. <Link className="elo" href="/conta/bandas">Publique o primeiro</Link>.</>}</Vazio>}
    <Paginas p={p} mais={as.length > N} query={{ tipo, estado, interesse }} base="/bandas" />
    <section className="mt-16"><div className="flex flex-wrap items-end justify-between gap-4"><h2 className="titulo text-3xl">Músicos</h2>{musicos.length > 0 && <Link className="elo" href="/musicos">Ver todos os currículos</Link>}</div>{musicos.length ? <Grade>{musicos.map((c) => <CartaoMusico key={c.user_id} c={c} />)}</Grade> : <p className="mt-4 text-slate-300">Os currículos aprovados aparecem aqui.</p>}</section></Pagina>;
}
