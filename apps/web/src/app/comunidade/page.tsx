import type { Metadata } from 'next';
import Link from 'next/link';
import { Chamada, Convite, Faixa, Heroi, Lista, Passos } from '@/components/Blocos';
import { CartaoPost, Filtro, Grade, Paginas, Vazio } from '@/components/Secoes';
import { supabaseServidor } from '@/lib/supabase/server';
import { NOME_POST, type Post } from '@/lib/tipos';
export const metadata: Metadata = { title: 'Comunidade', description: 'Vídeos, áudios e textos dos associados do Guitarra Master.' };
const N = 12;
export default async function Comunidade({ searchParams }: { searchParams: Promise<{ tipo?: string; instrumento?: string; p?: string }> }) {
  const s = await searchParams, p = Math.max(1, Math.floor(Number(s.p)) || 1), tipo = s.tipo && s.tipo in NOME_POST ? s.tipo : undefined, db = await supabaseServidor();
  let q = db.from('posts').select('*').eq('status', 'aprovado').order('created_at', { ascending: false }).range((p - 1) * N, p * N); if (tipo) q = q.eq('tipo', tipo); if (s.instrumento) q = q.eq('instrumento', s.instrumento);
  const [{ data, error }, { data: ins }] = await Promise.all([q, db.from('instrumentos').select('nome').eq('ativo', true).order('ordem')]); if (error) throw new Error(error.message);
  const posts = (data ?? []) as Post[];
  return <main><Heroi titulo={<>O palco é <span className="text-orange-400">de quem toca</span></>} motivo="ondas" acoes={<><Link className="btn" href="/conta/publicacoes">Publicar meu som</Link><a className="btn2" href="#feed">Ouvir os colegas</a></>}>Mostre uma música, um estudo ou uma história em vídeo, áudio ou texto. Curta, comente e acompanhe a evolução de quem está no mesmo caminho.</Heroi>
    <Faixa id="feed" titulo="Publicações"><form className="mt-8 flex flex-wrap items-end gap-4"><Filtro nome="tipo" rotulo="Tipo" valor={tipo} opcoes={Object.entries(NOME_POST)} /><Filtro nome="instrumento" rotulo="Instrumento" valor={s.instrumento} opcoes={(ins ?? []).map((i) => [i.nome, i.nome])} /><button className="btn2 mini mb-0.5">Filtrar</button></form>
      {posts.length ? <Grade>{posts.slice(0, N).map((x) => <CartaoPost key={x.id} p={x} />)}</Grade> : tipo || s.instrumento ? <Vazio>Nenhuma publicação com esses filtros. <Link className="elo" href="/comunidade">Ver todas</Link>.</Vazio> : <Convite motivo="ondas" titulo="A primeira publicação pode ser a sua" acao={<Link className="btn" href="/conta/publicacoes">Publicar agora</Link>}>Não precisa ser perfeito. Um trecho de um minuto, gravado no celular, já serve para receber incentivo e se ouvir com outros ouvidos daqui a alguns meses.</Convite>}
      <Paginas p={p} mais={posts.length > N} query={{ tipo, instrumento: s.instrumento }} base="/comunidade" /></Faixa>
    <Faixa clara titulo="Como publicar"><Passos clara itens={[['Grave', 'Vídeo ou áudio de até 50 MB, um link do YouTube ou um texto.'], ['Envie', 'Conte o que está tocando, o instrumento e o estilo.'], ['Apareça', 'O administrador confere e a publicação entra no ar para todos.']]} /></Faixa>
    <Faixa titulo="O que publicar"><Lista itens={[['O antes e o depois', 'Grave a mesma frase hoje e daqui a um mês. A diferença motiva você e quem está começando.'], ['A frase da semana', 'Uma ideia curta que você tirou de ouvido ou criou em cima da pentatônica.'], ['Bastidores', 'O ensaio da banda, a primeira apresentação, o erro que virou aprendizado.'], ['Seu equipamento', 'Como você tira aquele timbre e o que mudaria hoje.']]} />
      <div className="mt-12 rounded-2xl border border-white/10 bg-white/5 p-6 md:p-10"><h3 className="text-xl font-bold">Combinados da comunidade</h3><ul className="mt-4 grid list-disc gap-x-10 gap-y-2 pl-5 text-slate-300 md:grid-cols-2"><li>Critique a ideia, nunca a pessoa.</li><li>Publique só o que você tem direito de mostrar.</li><li>Peça autorização a quem aparece com você.</li><li>Viu algo errado? Use o botão Denunciar.</li><li>Até os 16 anos, a conta curte, mas não publica nem comenta.</li></ul></div></Faixa>
    <Chamada titulo="Toca e quer companhia?" texto="Publique seu currículo musical e encontre gente para formar banda." href="/bandas" botao="Ver bandas e músicos" /></main>;
}
