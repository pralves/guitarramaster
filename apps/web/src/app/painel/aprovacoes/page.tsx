import Link from 'next/link';
import { Formulario } from '@/components/Forms';
import { decidirComentario, decidirCurso } from '@/lib/acoes/painel';
import { data } from '@/lib/formatos';
import { exigirAdmin } from '@/lib/sessao';
import type { Comentario, Curso } from '@/lib/tipos';
export default async function Aprovacoes() {
  const { db } = await exigirAdmin();
  const [{ data: cs }, { data: co }] = await Promise.all([db.from('cursos').select('*').eq('status', 'em_aprovacao').order('updated_at'), db.from('comentarios').select('*,aulas(titulo)').eq('denunciado', true).order('created_at')]);
  const cursos = (cs ?? []) as Curso[], comentarios = (co ?? []) as (Comentario & { aulas: { titulo: string } })[];
  return <><h1 className="h2">Aprovações</h1>{!cursos.length && !comentarios.length && <p className="mt-6 text-slate-300">Nada esperando por você.</p>}
    {cursos.length > 0 && <section className="mt-8"><h2 className="text-lg font-bold">Cursos enviados pelo professor</h2><ul className="mt-4 space-y-4">{cursos.map((c) => <li key={c.id} className="cartao"><p className="font-bold">{c.titulo}</p><p className="mt-1 text-sm text-slate-300">{c.professor_nome}. {c.resumo}</p><p className="mt-2 flex gap-5 text-sm"><Link className="elo" href={`/cursos/${c.slug}`}>Ver prévia</Link><Link className="elo" href={`/painel/cursos/${c.id}`}>Editar</Link></p><Formulario acao={decidirCurso} className="mt-4 space-y-3"><input type="hidden" name="id" value={c.id} /><label className="rotulo">Motivo, se recusar ou pedir ajuste<input className="campo" name="motivo" maxLength={500} /></label><div className="flex gap-3"><button className="btn mini" name="intencao" value="aprovar">Aprovar e publicar</button><button className="btn2 mini" name="intencao" value="recusar">Recusar</button></div></Formulario></li>)}</ul></section>}
    {comentarios.length > 0 && <section className="mt-10"><h2 className="text-lg font-bold">Comentários denunciados</h2><ul className="mt-4 space-y-4">{comentarios.map((c) => <li key={c.id} className="cartao"><p className="text-sm text-slate-400">{c.autor_nome}, {c.aulas.titulo}, {data(c.created_at)}</p><p className="mt-2 whitespace-pre-line">{c.texto}</p><div className="mt-4 flex gap-3">{([['manter', 'Manter', 'btn mini'], ['ocultar', 'Ocultar', 'btn2 mini']] as const).map(([v, t, k]) => <form key={v} action={decidirComentario}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="intencao" value={v} /><button className={k}>{t}</button></form>)}</div></li>)}</ul></section>}</>;
}
