import Link from 'next/link';
import type { ReactNode } from 'react';
import { Carrossel } from '@/components/Carrossel';
import { CartaoCurso } from '@/components/CartaoCurso';
import { CartaoAnuncio, CartaoConteudo, CartaoPost, CartaoProduto, CartaoWorkshop } from '@/components/Secoes';
import { siteUrl } from '@/lib/config';
import { supabaseServidor } from '@/lib/supabase/server';
import type { Anuncio, Aula, Banner, ConteudoEditorial, Curso, Post, Produto, Workshop } from '@/lib/tipos';

const DEPOIMENTOS = [
  ['UJhs4JX5Wsc', 'Roberto Frejat', '', 'Ele é um professor excelente, toca guitarra muito bem e vocês têm muita coisa para aprender com ele.'],
  ['Lf4A3XKMHwQ', 'Fernando Magalhães', 'Barão Vermelho', 'O Valladão abriu meu horizonte na guitarra. Curso maravilhoso que me ensinou técnicas e jazz, organizando a minha cabeça.'],
  ['XYvhH5IWZJE', 'Otávio Rocha', 'Blues Etílicos', 'Abriu muito a minha cabeça em relação ao conhecimento do braço da guitarra e os modos gregos.'],
  ['ySJ8Z8QYK1I', 'Sandro Lustosa', '', 'Sua percepção de harmonia e melodia ajudaram na minha carreira inteira.'],
  ['nV4oDJ5-kLk', 'Jeferson Gonçalves', 'Gaitista', ''], ['I57fgW6TkkQ', 'Marco Schneider', '', ''],
] as const;
const PONTOS = [['Improviso fluente', 'Aprenda a improvisar com fluência e tirar músicas de ouvido.'], ['Autonomia harmônica', 'Pare de ser um "papagaio" que só decora músicas.'], ['Do básico ao avançado', 'Das tríades até acordes de 11ª e 13ª.'], ['Material completo', 'PDFs, tablaturas e backing tracks para praticar.']] as const;

const EXPLORE = [['/aulas-particulares', 'Aulas particulares', 'Individuais e ao vivo, pelo Zoom.'], ['/workshops', 'Workshops', 'Encontros presenciais no Rio de Janeiro.'], ['/videoblog', 'Videoblog', 'Pílulas de teoria musical, música e guitarra.'], ['/entrevistas', 'Entrevistas', 'Conversas com músicos convidados.'], ['/comunidade', 'Comunidade', 'Mostre seu som em vídeo, áudio ou texto.'], ['/bandas', 'Bandas e músicos', 'Forme sua banda e publique seu currículo musical.'], ['/loja', 'Loja', 'Livros, instrumentos e acessórios.'], ['/cursos/minicurso', 'Minicurso grátis', 'Quatro aulas para começar hoje.']] as const;
const Faixa = ({ titulo, href, itens }: { titulo: string; href: string; itens: ReactNode[] }) => (itens.length ? <section className="px-6 py-10 xl:px-0"><div className="flex flex-wrap items-end justify-between gap-4"><h2 className="titulo text-3xl md:text-4xl">{titulo}</h2><Link className="elo" href={href}>Ver tudo</Link></div><div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{itens}</div></section> : null);

export default async function Inicio() {
  const db = await supabaseServidor();
  const agora = new Date().toISOString();
  const [{ data: banners }, { data: cursos }, { data: mini }] = await Promise.all([
    db.from('banners').select('*').eq('ativo', true).or(`inicio.is.null,inicio.lte.${agora}`).or(`fim.is.null,fim.gt.${agora}`).order('ordem'),
    db.from('cursos').select('*,aulas(id)').eq('status', 'publicado').order('ordem').limit(6),
    db.from('cursos').select('id,aulas(*)').eq('slug', 'minicurso').maybeSingle(),
  ]);
  const [wk, bl, en, po, an, pr] = await Promise.all([
    db.from('workshops').select('*').eq('publicado', true).gt('inicio', agora).order('inicio').limit(3), db.from('conteudos').select('*').eq('tipo', 'blog').eq('publicado', true).lte('publicado_em', agora).order('publicado_em', { ascending: false }).limit(3),
    db.from('conteudos').select('*').eq('tipo', 'entrevista').eq('publicado', true).lte('publicado_em', agora).order('publicado_em', { ascending: false }).limit(3), db.from('posts').select('*').eq('status', 'aprovado').order('created_at', { ascending: false }).limit(3),
    db.from('anuncios').select('*').eq('status', 'aprovado').eq('ativo', true).order('created_at', { ascending: false }).limit(3), db.from('produtos').select('*').eq('ativo', true).order('ordem').limit(3)]);
  const lista = (cursos ?? []) as (Curso & { aulas: { id: number }[] })[];
  const aulasMini = ((mini?.aulas ?? []) as Aula[]).sort((a, b) => a.ordem - b.ordem);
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
            <div className="mt-8 flex flex-col gap-4 sm:flex-row"><Link href="/cursos" className="btn">Ver os cursos</Link><Link href="/cursos/minicurso" className="btn2">Aulas grátis</Link></div>
          </div>
          <div className="relative mx-auto w-full max-w-md overflow-hidden rounded-[2rem] border border-white/10 bg-cartao shadow-2xl">
            <img src="/images/valladao-hero.webp" alt="Alexandre Valladão com guitarra" width={1000} height={1500} className="aspect-[4/5] w-full object-cover" />
            <span className="absolute left-5 top-5 rounded-full bg-orange-400 px-5 py-2 text-xs font-bold uppercase tracking-widest text-orange-950">50+ anos</span>
            <span className="absolute bottom-5 right-5 rounded-full border border-white/20 bg-noite/80 px-5 py-2 text-xs font-bold uppercase tracking-widest">10.000+ alunos</span>
          </div>
        </section>

        <section id="cursos" className="px-6 py-12 xl:px-0">
          <h2 className="h2">Cursos</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{lista.map((c) => <CartaoCurso key={c.id} c={c} aulas={c.aulas.length} />)}</div>
        </section>

        <section id="explore" className="px-6 py-12 xl:px-0"><h2 className="h2">Muito além das aulas</h2><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{EXPLORE.map(([h, t, d]) => <Link key={h} href={h} className="cartao block transition hover:border-orange-300 hover:bg-white/10"><h3 className="titulo text-2xl">{t}</h3><p className="mt-3 text-sm leading-relaxed text-slate-300">{d}</p></Link>)}</div></section>
        <Faixa titulo="Próximos workshops" href="/workshops" itens={((wk.data ?? []) as Workshop[]).map((w) => <CartaoWorkshop key={w.id} w={w} />)} />
        <Faixa titulo="Videoblog" href="/videoblog" itens={((bl.data ?? []) as ConteudoEditorial[]).map((c) => <CartaoConteudo key={c.id} c={c} />)} />
        <Faixa titulo="Entrevistas" href="/entrevistas" itens={((en.data ?? []) as ConteudoEditorial[]).map((c) => <CartaoConteudo key={c.id} c={c} />)} />
        <Faixa titulo="Da comunidade" href="/comunidade" itens={((po.data ?? []) as Post[]).map((p) => <CartaoPost key={p.id} p={p} />)} />
        <Faixa titulo="Bandas e músicos" href="/bandas" itens={((an.data ?? []) as Anuncio[]).map((a) => <CartaoAnuncio key={a.id} a={a} />)} />
        <Faixa titulo="Loja" href="/loja" itens={((pr.data ?? []) as Produto[]).map((p) => <CartaoProduto key={p.id} p={p} />)} />

        <section id="depoimentos" className="rounded-[2rem] bg-claro px-6 py-12 text-slate-950 md:px-10 lg:px-14">
          <h2 className="h2">Depoimentos</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DEPOIMENTOS.map(([id, nome, banda, frase]) => (
              <figure key={id} className="rounded-2xl border border-slate-300 bg-white/70 p-5">
                <iframe className="aspect-[9/16] w-full rounded-xl" src={`https://www.youtube-nocookie.com/embed/${id}`} title={`Depoimento de ${nome}`} loading="lazy" allow="encrypted-media; picture-in-picture; web-share" allowFullScreen />
                {frase && <blockquote className="mt-5 text-sm leading-relaxed text-slate-700">“{frase}”</blockquote>}
                <figcaption className="mt-4 text-sm font-bold">{nome}{banda && <span className="block font-normal text-slate-600">{banda}</span>}</figcaption>
              </figure>))}
          </div>
        </section>

        <section id="curso" className="grid gap-6 px-6 py-16 md:grid-cols-4 xl:px-0">
          <div className="md:col-span-4 lg:col-span-2 lg:row-span-2"><h2 className="h2">O que é o Guitarra Master?</h2><p className="mt-5 max-w-2xl leading-relaxed text-slate-300">Cursos curtos, de 4 a 6 aulas, ao vivo e gravados, que somam um caminho completo de 7 níveis progressivos.</p></div>
          {PONTOS.map(([t, d]) => <article key={t} className="cartao md:col-span-2 lg:col-span-1"><h3 className="text-base font-bold">{t}</h3><p className="mt-2 text-sm leading-relaxed text-slate-300">{d}</p></article>)}
        </section>

        <section id="minicurso" className="grid gap-10 rounded-[2rem] bg-claro px-6 py-12 text-slate-950 md:px-10 lg:grid-cols-[0.85fr_1.15fr] lg:px-14">
          <div><h2 className="h2">Comece agora sem pagar nada!</h2><p className="mt-5 leading-relaxed text-slate-700">Libere 4 aulas gratuitas e veja sua técnica evoluir em poucos dias.</p><Link href="/cursos/minicurso" className="btn mt-8 bg-slate-950 text-white hover:bg-slate-800">Quero as 4 aulas grátis</Link></div>
          <ol className="grid gap-4 sm:grid-cols-2">{aulasMini.map((a) => <li key={a.id} className="rounded-2xl border border-slate-300 bg-white/60 p-5"><span className="text-sm font-bold text-orange-800">Aula {a.ordem}</span><h3 className="mt-3 font-bold">{a.titulo}</h3><p className="mt-2 text-sm leading-relaxed text-slate-700">{a.descricao}</p></li>)}</ol>
        </section>

        <section id="metodologia" className="mt-16 grid gap-8 rounded-[2rem] bg-slate-950 px-6 py-14 md:px-10 lg:grid-cols-[0.9fr_1.1fr] lg:px-14">
          <h2 className="h2">Por que o Guitarra Master é diferente?</h2>
          <p className="leading-relaxed text-slate-300 md:text-lg">Baseado no consagrado método de Gaetano Galifi, o professor Alexandre Valladão ensina que “Simplificar é mais difícil que complicar”. Em vez de decorar dezenas de formas geométricas, você dominará toda a música a partir de apenas 2 Esquemas (A e B). O objetivo é encontrar a sua “Impressão Digital” musical e tocar com o seu próprio estilo.</p>
        </section>

        <section id="publico" className="px-6 py-16 xl:px-0">
          <h2 className="h2">Para quem é este curso?</h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">{['Iniciantes a partir de 7 anos que querem construir uma fundação sólida e sem vícios.', 'Guitarristas travados ou autodidatas que querem entender o braço do instrumento e a harmonia.', 'Baixistas e outros instrumentistas interessados em dominar harmonia funcional.'].map((t) => <li key={t} className="cartao leading-relaxed text-slate-200">{t}</li>)}</ul>
        </section>

        <section id="professor" className="grid gap-10 rounded-[2rem] bg-claro px-6 py-12 text-slate-950 md:px-10 lg:grid-cols-[0.8fr_1.2fr] lg:px-14">
          <div><img src="/images/valladao.webp" alt="Alexandre Valladão tocando guitarra semiacústica" width={400} height={231} className="w-full rounded-2xl" loading="lazy" /></div>
          <div className="space-y-4 leading-relaxed text-slate-700">
            <h2 className="h2 text-slate-950">Alexandre Valladão</h2>
            <p>Com mais de 50 anos de experiência, Alexandre Valladão já ensinou mais de 10.000 alunos.</p>
            <p>Começou a tocar violão aos 7 anos de idade, passando para a guitarra aos 13 anos. Estudou guitarra com Gaetano Galifi, violão clássico no Conservatório Brasileiro de Música com o Zimbo Trio, Harmonia Funcional e Análise Melódica com Glauton Campello.</p>
            <p>Tocou nas bandas Pó de Guaraná, Frutos da Cidade e Grupo Instrumental Mosaico, com os componentes do grupo Bacamarte e também com Ana Duá, Marcos Monteiro, Embromation Society, Rogério Leão e Metamorphose. Como produtor, trabalhou nos CDs de India Tiso, Celso Blues Boy e da banda Congala, dos quais também participou como guitarrista. Foi ainda produtor, junto com Frejat, do CD de Gaetano Galifi. Produziu duas músicas de Jaína de Pernambuco e participou como instrumentista e produtor associado do CD “Vozes e Harmonia”, de Toninho Horta, indicado ao Grammy Latino 2010.</p>
            <p>Fez participações em shows com Barão Vermelho, Blues Etílicos, Big Alambique e Midnight Blues Band. Seu primeiro álbum instrumental, “Janela Aberta”, conta com dez faixas e participações de Frejat, Toninho Horta, Otávio Rocha, Guto Goffi, Flávio Guimarães, Jorge Valladão e Glauton Campello.</p>
          </div>
        </section>
        <section className="px-6 pt-16 text-center xl:px-0"><h2 className="h2 mx-auto max-w-4xl">Dê o próximo passo na sua jornada musical.</h2><Link href="/cursos" className="btn mt-8">Quero ser um Guitarra Master</Link></section>
      </main>
    </>
  );
}
