import Link from 'next/link';
import type { ReactNode } from 'react';
import { Carrossel } from '@/components/Carrossel';
import { reais } from '@gm/core';
import { Arte, type Motivo } from '@/components/Arte';
import { Depoimentos } from '@/components/Depoimentos';
import { BracoInterativo } from '@/components/Estudo';
import { CartaoAnuncio, CartaoConteudo, CartaoPost, CartaoProduto, CartaoWorkshop } from '@/components/Secoes';
import { siteUrl } from '@/lib/config';
import { supabaseServidor } from '@/lib/supabase/server';
import type { Anuncio, Banner, ConteudoEditorial, Post, Produto, Workshop } from '@/lib/tipos';

const FAIXAS: [string, string, string, Motivo][] = [['/workshops', 'Workshops', 'Um dia de prática presencial no Rio, em grupo pequeno.', 'palco'], ['/videoblog', 'Videoblog', 'Pílulas de teoria, música e guitarra para assistir em minutos.', 'pilula'], ['/entrevistas', 'Entrevistas', 'Quem vive de música conta como estudou, errou e chegou lá.', 'microfone'], ['/comunidade', 'Comunidade', 'Publique seu som em vídeo, áudio ou texto e ouça o dos colegas.', 'ondas'], ['/bandas', 'Bandas e músicos', 'Encontre quem falta na banda e monte seu currículo musical.', 'rede'], ['/loja', 'Loja', 'O livro do método, instrumentos e acessórios escolhidos.', 'livro']];
const Faixa = ({ titulo, href, itens }: { titulo: string; href: string; itens: ReactNode[] }) => (itens.length ? <section className="px-6 py-10 xl:px-0"><div className="flex flex-wrap items-end justify-between gap-4"><h2 className="titulo text-3xl md:text-4xl">{titulo}</h2><Link className="elo" href={href}>Ver tudo</Link></div><div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{itens}</div></section> : null);

export default async function Inicio() {
  const db = await supabaseServidor();
  const agora = new Date().toISOString();
  const [{ data: banners }, { data: cursos }] = await Promise.all([
    db.from('banners').select('*').eq('ativo', true).or(`inicio.is.null,inicio.lte.${agora}`).or(`fim.is.null,fim.gt.${agora}`).order('ordem'),
    db.from('cursos').select('preco_mensal_centavos').eq('status', 'publicado').not('preco_mensal_centavos', 'is', null).order('preco_mensal_centavos').limit(1),
  ]);
  const [wk, bl, en, po, an, pr] = await Promise.all([
    db.from('workshops').select('*').eq('publicado', true).gt('inicio', agora).order('inicio').limit(3), db.from('conteudos').select('*').eq('tipo', 'blog').eq('publicado', true).lte('publicado_em', agora).order('publicado_em', { ascending: false }).limit(3),
    db.from('conteudos').select('*').eq('tipo', 'entrevista').eq('publicado', true).lte('publicado_em', agora).order('publicado_em', { ascending: false }).limit(3), db.from('posts').select('*').eq('status', 'aprovado').order('created_at', { ascending: false }).limit(3),
    db.from('anuncios').select('*').eq('status', 'aprovado').eq('ativo', true).order('created_at', { ascending: false }).limit(3), db.from('produtos').select('*').eq('ativo', true).order('destaque', { ascending: false }).order('ordem').limit(3)]);
  const menor = cursos?.[0]?.preco_mensal_centavos as number | undefined;
  const dados = { '@context': 'https://schema.org', '@type': 'EducationalOrganization', name: 'Guitarra Master', url: siteUrl(), logo: `${siteUrl()}/icon.png`, founder: { '@type': 'Person', name: 'Alexandre Valladão' } };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, '\\u003c') }} />
      <Carrossel banners={(banners ?? []) as Banner[]} />
      <main className="digital relative mx-auto max-w-[96rem] xl:px-12">
        <section id="hero" className="grid items-center gap-10 px-6 py-14 lg:grid-cols-[1.3fr_0.7fr] xl:px-0">
          <div>
            <p className="olho">Alexandre Valladão apresenta</p>
            <h1 className="titulo mt-4 text-[4.2rem] leading-[0.9] sm:text-[6.4rem] lg:text-[8.5rem]">Guitarra<br /><span className="text-orange-400">Master</span></h1>
            <p className="mt-6 max-w-2xl text-2xl font-semibold leading-tight md:text-4xl">A Maior Jornada Musical da Sua Vida. Desenvolva sua Impressão Digital.</p>
            <p className="mt-5 max-w-xl leading-relaxed text-slate-300 md:text-lg">Destrave sua improvisação e domine a harmonia do Blues ao Jazz usando apenas 2 esquemas fundamentais.</p>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row"><Link href="/cursos/minicurso" className="btn">Começar grátis</Link><Link href="/cursos" className="btn2">Ver os cursos</Link></div>
          </div>
          <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-[2rem] border border-white/10 bg-cartao shadow-2xl">
            <img src="/images/valladao-hero.webp" alt="Alexandre Valladão com guitarra" width={1000} height={1500} className="aspect-[4/5] w-full object-cover" />
            <span className="absolute left-5 top-5 rounded-full bg-orange-400 px-5 py-2 text-xs font-bold uppercase tracking-widest text-orange-950">50+ anos</span>
            <span className="absolute bottom-5 right-5 rounded-full border border-white/20 bg-noite/80 px-5 py-2 text-xs font-bold uppercase tracking-widest">10.000+ alunos</span>
          </div>
        </section>

        <section id="cursos" className="px-6 py-12 xl:px-0">
          <div className="flex flex-wrap items-end justify-between gap-4"><h2 className="h2">Três jeitos de aprender</h2><Link href="/cursos#caminho" className="elo">Ajude-me a escolher</Link></div>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">{([['/cursos/minicurso', 'Minicurso grátis', 'Quatro aulas gravadas para conhecer o método sem pagar nada.', 'Começar agora', '/images/banner-minicurso.webp'], ['/cursos#catalogo', 'Cursos', `De 4 a 6 aulas por assunto, ao vivo e gravadas${menor ? `, a partir de ${reais(menor)} por mês` : ''}.`, 'Ver os cursos', '/images/banner-pentatonica.webp'], ['/cursos#particulares', 'Aulas particulares', 'Só você e o professor pelo Zoom, em aula avulsa ou plano mensal.', 'Escolher horário', '']] as const).map(([h, t, d, bt, img]) => <Link key={h} href={h} className="group relative flex min-h-[26rem] flex-col justify-end overflow-hidden rounded-[2rem]">{img ? <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover object-[65%_30%] transition duration-500 group-hover:scale-105" loading="lazy" /> : <Arte motivo="aula" className="absolute inset-x-0 top-0 h-[62%] w-full transition duration-500 group-hover:scale-105" />}<span className="relative bg-gradient-to-t from-noite via-noite/90 to-transparent p-7 pt-24"><span className="titulo block text-4xl">{t}</span><span className="mt-3 block leading-relaxed text-slate-200">{d}</span><span className="mt-5 block font-bold text-orange-300">{bt}</span></span></Link>)}</div>
        </section>

        <section id="explore" className="px-6 py-12 xl:px-0"><h2 className="h2">Muito além das aulas</h2><div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{FAIXAS.map(([h, t, d, m]) => <Link key={h} href={h} className="group block"><Arte motivo={m} className="aspect-[16/9] w-full rounded-2xl" /><h3 className="titulo mt-5 text-3xl group-hover:text-orange-300">{t}</h3><p className="mt-2 leading-relaxed text-slate-300">{d}</p></Link>)}</div></section>
        <Faixa titulo="Próximos workshops" href="/workshops" itens={((wk.data ?? []) as Workshop[]).map((w) => <CartaoWorkshop key={w.id} w={w} />)} />
        <Faixa titulo="Videoblog" href="/videoblog" itens={((bl.data ?? []) as ConteudoEditorial[]).map((c) => <CartaoConteudo key={c.id} c={c} />)} />
        <Faixa titulo="Entrevistas" href="/entrevistas" itens={((en.data ?? []) as ConteudoEditorial[]).map((c) => <CartaoConteudo key={c.id} c={c} />)} />
        <Faixa titulo="Da comunidade" href="/comunidade" itens={((po.data ?? []) as Post[]).map((p) => <CartaoPost key={p.id} p={p} />)} />
        <Faixa titulo="Bandas e músicos" href="/bandas" itens={((an.data ?? []) as Anuncio[]).map((a) => <CartaoAnuncio key={a.id} a={a} />)} />
        <Faixa titulo="Loja" href="/loja" itens={((pr.data ?? []) as Produto[]).map((p) => <CartaoProduto key={p.id} p={p} />)} />

        <section id="depoimentos" className="mt-6 rounded-[2rem] bg-claro px-6 py-12 text-slate-950 md:px-10 lg:px-14"><div className="flex flex-wrap items-end justify-between gap-4"><h2 className="h2">Quem estudou com ele</h2><Link href="/depoimentos" className="font-semibold text-orange-800 underline underline-offset-4">Ver todos</Link></div><Depoimentos n={3} /></section>

        <section id="braco" className="px-6 py-16 xl:px-0"><h2 className="h2">Toque agora</h2><p className="mt-4 max-w-2xl text-slate-300">Escolha o tom e a escala e toque nas notas do braço para ouvir.</p><BracoInterativo /></section>

        <section id="metodologia" className="grid gap-8 rounded-[2rem] bg-slate-950 px-6 py-14 md:px-10 lg:grid-cols-[0.9fr_1.1fr] lg:px-14">
          <h2 className="h2">Por que o Guitarra Master é diferente?</h2>
          <p className="leading-relaxed text-slate-300 md:text-lg">Baseado no consagrado método de Gaetano Galifi, o professor Alexandre Valladão ensina que “Simplificar é mais difícil que complicar”. Em vez de decorar dezenas de formas geométricas, você dominará toda a música a partir de apenas 2 Esquemas (A e B). O objetivo é encontrar a sua “Impressão Digital” musical e tocar com o seu próprio estilo.</p>
        </section>

        <section id="professor" className="mt-16 grid items-center gap-10 rounded-[2rem] bg-claro px-6 py-12 text-slate-950 md:px-10 lg:grid-cols-2 lg:px-14"><img src="/images/valladao.webp" alt="Alexandre Valladão tocando guitarra semiacústica" width={400} height={231} className="w-full rounded-2xl" loading="lazy" /><div><h2 className="h2">Alexandre Valladão</h2><p className="mt-5 text-lg leading-relaxed text-slate-700">Mais de 50 anos de música e mais de 10.000 alunos. Tocou com integrantes do Bacamarte, fez participações em shows com Barão Vermelho e Blues Etílicos e lançou o álbum instrumental “Janela Aberta”.</p><Link href="/professor" className="btn mt-8">Conhecer o professor</Link></div></section>
        <section className="px-6 pt-16 text-center xl:px-0"><h2 className="h2 mx-auto max-w-4xl">Dê o próximo passo na sua jornada musical.</h2><Link href="/cursos/minicurso" className="btn mt-8">Quero ser um Guitarra Master</Link></section>
      </main>
    </>
  );
}
