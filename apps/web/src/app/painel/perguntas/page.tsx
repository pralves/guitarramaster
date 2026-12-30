import { Formulario } from '@/components/Forms';
import { YouTube } from '@/components/Secoes';
import { responder } from '@/lib/acoes/painel';
import { data } from '@/lib/formatos';
import { exigirEquipe } from '@/lib/sessao';
import type { Pergunta } from '@/lib/tipos';
type P = Pergunta & { aulas: { titulo: string; cursos: { titulo: string } } };
export default async function Perguntas() {
  const { db, perfil, admin } = await exigirEquipe();
  let q = db.from('perguntas').select('*,aulas!inner(titulo,cursos!inner(titulo,professor_id))').order('respondida_em', { ascending: false, nullsFirst: true }).order('created_at').limit(100); if (!admin) q = q.eq('aulas.cursos.professor_id', perfil.id);
  const ps = ((await q).data ?? []) as P[];
  return <><h1 className="titulo text-4xl md:text-5xl">Perguntas</h1>{!ps.length && <p className="mt-6 text-slate-300">Nenhuma pergunta até agora.</p>}<ul className="mt-8 space-y-5">{ps.map((p) => <li key={p.id} className="cartao"><p className="text-sm text-slate-400">{p.aulas.cursos.titulo}, {p.aulas.titulo}, {data(p.created_at)}{p.resposta ? '' : <b className="text-orange-300"> sem resposta</b>}</p><p className="mt-2 whitespace-pre-line">{p.texto}</p>{p.video_id && <div className="mt-4 max-w-xl"><YouTube id={p.video_id} titulo="Vídeo do aluno" /></div>}
    <Formulario acao={responder} className="mt-4"><input type="hidden" name="id" value={p.id} /><label className="rotulo">Resposta<textarea className="campo" name="resposta" rows={3} defaultValue={p.resposta ?? ''} required maxLength={4000} /></label><label className="rotulo mt-3 block">Resposta em vídeo, se quiser<input className="campo" name="video" defaultValue={p.resposta_video ? `https://youtu.be/${p.resposta_video}` : ''} placeholder="https://youtu.be/..." /></label>{p.video_id ? <p className="dica mt-3">Perguntas com vídeo ficam só entre você e o aluno.</p> : <label className="mt-3 flex gap-2 text-sm"><input type="checkbox" name="visivel_turma" defaultChecked={p.visivel_turma} /> Mostrar para a turma, sem o nome do aluno</label>}<button className="btn mini mt-3">{p.resposta ? 'Atualizar resposta' : 'Responder'}</button></Formulario></li>)}</ul></>;
}
