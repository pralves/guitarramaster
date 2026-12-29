import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { reais } from '@gm/core';
import { Pagina } from '@/components/Estrutura';
import { Formulario } from '@/components/Forms';
import { EmailPagador, PlanoAnual } from '@/components/Planos';
import { assinar } from '@/lib/acoes/aluno';
import { siteUrl } from '@/lib/config';
import { data, dataHora, liberado } from '@/lib/formatos';
import { sessao } from '@/lib/sessao';
import { supabaseServidor } from '@/lib/supabase/server';
import { NOME_FORMATO, type Aula, type Curso, type Trilha } from '@/lib/tipos';

const buscar = cache(async (slug: string) => {
  const db = await supabaseServidor();
  const { data, error } = await db.from('cursos').select('*,aulas(*),instrumentos(nome),trilhas(*)').eq('slug', slug).maybeSingle();
  if (error) throw new Error(error.message);
  return data as (Curso & { aulas: Aula[]; instrumentos: { nome: string } | null; trilhas: Trilha | null }) | null;
});
type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = await buscar((await params).slug);
  return c ? { title: c.titulo, description: c.resumo ?? undefined, openGraph: c.banner_url ? { images: [c.banner_url] } : undefined } : {};
}
export default async function PaginaCurso({ params }: P) {
  const { slug } = await params, c = await buscar(slug);
  if (!c) notFound();
  const { db, perfil } = await sessao();
  const [{ data: acesso }, { data: notas }] = await Promise.all([perfil ? db.rpc('meu_acesso', { p_curso: c.id }) : Promise.resolve({ data: false }), db.rpc('nota_curso', { p_curso: c.id })]);
  const nota = (notas as { media: number | null; total: number }[] | null)?.[0];
  const aulas = c.aulas.filter((a) => a.publicada).sort((a, b) => a.ordem - b.ordem), aberto = liberado(c.libera_em);
  const entrar = `/entrar?proximo=${encodeURIComponent(`/cursos/${slug}`)}`;
  const dados = { '@context': 'https://schema.org', '@type': 'Course', name: c.titulo, description: c.resumo ?? c.titulo, provider: { '@type': 'Organization', name: 'Guitarra Master', sameAs: siteUrl() }, offers: { '@type': 'Offer', category: c.gratuito ? 'Free' : 'Subscription', price: (c.preco_mensal_centavos ?? 0) / 100, priceCurrency: 'BRL' }, hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online', courseWorkload: `PT${Math.max(1, aulas.length)}H` } };
  return (
    <Pagina>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, '\\u003c') }} />
      {c.status !== 'publicado' && <p className="mb-6 rounded-xl border border-orange-300/40 bg-orange-400/10 px-4 py-3 text-sm">Prévia: este curso ainda não está publicado.</p>}
      <div className="grid gap-10 lg:grid-cols-[1.4fr_0.6fr]">
        <div>
          <p className="text-sm font-semibold text-orange-300">{[c.instrumentos?.nome, NOME_FORMATO[c.formato], c.nivel].filter(Boolean).join(', ')}</p>
          <h1 className="h2 mt-3">{c.titulo}</h1>
          <p className="mt-5 text-lg text-slate-200">{c.resumo}</p>
          <p className="mt-4 text-sm text-slate-400">Com {c.professor_nome}{c.inicio ? `. De ${data(c.inicio)}${c.fim ? ` a ${data(c.fim)}` : ''}` : ''}{nota?.total ? `. Nota ${String(nota.media).replace('.', ',')} de 5, por ${nota.total} ${Number(nota.total) === 1 ? 'aluno' : 'alunos'}` : ''}.</p>
          {c.descricao && <p className="mt-6 whitespace-pre-line leading-relaxed text-slate-300">{c.descricao}</p>}
          <h2 className="titulo mt-12 text-3xl">Aulas</h2>
          <ol className="mt-5 divide-y divide-white/10 border-y border-white/10">
            {aulas.map((a) => (
              <li key={a.id} className="flex gap-5 py-5"><span className="titulo w-8 shrink-0 text-3xl text-orange-400">{a.ordem}</span>
                <div className="flex-1"><h3 className="font-bold">{a.titulo}</h3>{a.descricao && <p className="mt-1 text-sm text-slate-300">{a.descricao}</p>}{a.data_hora && <p className="mt-1 text-sm text-slate-400">Ao vivo: {dataHora(a.data_hora)}</p>}</div>
                {(acesso || (a.amostra && perfil && aberto)) ? <Link href={`/aprender/${slug}/${a.ordem}`} className="elo self-center text-sm">Assistir</Link> : a.amostra && aberto ? <Link href={entrar} className="elo self-center text-sm">Amostra grátis</Link> : null}</li>))}
          </ol>
        </div>
        <aside className="space-y-5 lg:pt-10">
          <div className="cartao">
            {acesso ? <><p className="text-lg font-bold">Você tem acesso a este curso</p>{aulas[0] && <Link href={`/aprender/${slug}/${aulas[0].ordem}`} className="btn mt-5 w-full">Ir para as aulas</Link>}</>
              : <>
                <p className="text-4xl font-bold">{c.gratuito ? 'Grátis' : c.preco_mensal_centavos ? reais(c.preco_mensal_centavos) : ''}{!c.gratuito && <span className="text-base font-normal text-slate-400"> por mês</span>}</p>
                <p className="mt-3 text-sm text-slate-300">{c.gratuito ? 'Crie sua conta e assista às 4 aulas quando quiser.' : 'Renova todo mês até você cancelar. Reembolso em até 7 dias da compra.'}</p>
                {!aberto && <p className="mt-4 font-semibold text-orange-300">Abre em {data(c.libera_em!)}</p>}
                {!perfil ? <Link href={c.gratuito ? `/cadastro?proximo=${encodeURIComponent(`/cursos/${slug}`)}` : entrar} className="btn mt-5 w-full">{c.gratuito ? 'Criar conta grátis' : aberto ? 'Entrar e assinar' : 'Entrar'}</Link>
                  : !c.gratuito && aberto && c.status === 'publicado' ? <Formulario acao={assinar} className="mt-5"><input type="hidden" name="plano" value="mensal" /><input type="hidden" name="curso_id" value={c.id} /><EmailPagador /><button className="btn w-full">Assinar por mês</button></Formulario> : null}
              </>}
          </div>
          {!acesso && c.trilhas?.ativa && c.trilhas.preco_anual_centavos && <PlanoAnual trilha={c.trilhas} cursos={[c]} />}
        </aside>
      </div>
    </Pagina>
  );
}
