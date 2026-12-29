import { Dobra } from '@/components/Dobra';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { EnvioMaterial, EnvioVideo } from '@/components/Envios';
import { FormCurso } from '@/components/FormCurso';
import { BotaoAcao, Formulario } from '@/components/Forms';
import { apagarAula, apagarCurso, apagarMaterial, salvarAula, salvarLink } from '@/lib/acoes/painel';
import { campoDataHora } from '@/lib/formatos';
import { opcoesCurso } from '@/lib/opcoes';
import { sessao } from '@/lib/sessao';
import type { Aula, Conteudo, Curso, Material } from '@/lib/tipos';
import { envioDeVideoAtivo } from '@/lib/video';
type AulaCompleta = Aula & { aulas_conteudo: Conteudo | null; materiais: Material[] };
function FormAula({ a, cursoId, ordem }: { a?: AulaCompleta; cursoId: number; ordem: number }) {
  const ct = a?.aulas_conteudo;
  return <Formulario acao={salvarAula} limparAoSalvar={!a} className="grid gap-4 md:grid-cols-2"><input type="hidden" name="id" value={a?.id ?? ''} /><input type="hidden" name="curso_id" value={cursoId} />
    <label className="rotulo md:col-span-2">Título *<input className="campo" name="titulo" defaultValue={a?.titulo} required maxLength={160} /></label>
    <label className="rotulo md:col-span-2">Descrição<textarea className="campo" name="descricao" rows={2} defaultValue={a?.descricao ?? ''} maxLength={4000} /></label>
    <label className="rotulo">Ordem<input className="campo" type="number" name="ordem" min={1} max={99} defaultValue={a?.ordem ?? ordem} required /></label>
    <label className="rotulo">Duração, em minutos<input className="campo" type="number" name="duracao_min" min={1} max={600} defaultValue={a?.duracao_min ?? ''} /></label>
    <label className="rotulo">Data e hora da aula ao vivo<input className="campo" type="datetime-local" name="data_hora" defaultValue={campoDataHora(a?.data_hora ?? null)} /></label>
    <label className="rotulo">Link do Zoom<input className="campo" type="url" name="zoom_url" placeholder="https://zoom.us/j/..." defaultValue={ct?.zoom_url ?? ''} /></label>
    <label className="rotulo md:col-span-2">Vídeo do YouTube (link)<input className="campo" name="youtube" defaultValue={ct?.video_provedor === 'youtube' ? `https://youtu.be/${ct.video_id}` : ''} />{ct?.video_provedor === 'bunny' && <span className="dica block font-normal">Esta aula já tem um vídeo enviado. Um link aqui o substitui.</span>}</label>
    <div className="flex flex-wrap gap-6 text-sm md:col-span-2"><label className="flex gap-2"><input type="checkbox" name="publicada" defaultChecked={a?.publicada ?? true} /> Visível para os alunos</label><label className="flex gap-2"><input type="checkbox" name="amostra" defaultChecked={a?.amostra} /> Amostra grátis</label>{ct?.video_id && <label className="flex gap-2"><input type="checkbox" name="remover_video" /> Remover o vídeo atual</label>}</div>
    <div><button className="btn mini">{a ? 'Salvar aula' : 'Adicionar aula'}</button></div></Formulario>;
}
export default async function Editar({ params }: { params: Promise<{ id: string }> }) {
  const cursoId = Number((await params).id) || 0, { db, ...o } = await opcoesCurso(), { perfil } = await sessao();
  const { data } = await db.from('cursos').select('*').eq('id', cursoId).maybeSingle(), c = data as Curso | null;
  if (!c || (!o.admin && c.professor_id !== perfil?.id)) notFound();
  const { data: as } = await db.from('aulas').select('*,aulas_conteudo(*),materiais(*)').eq('curso_id', cursoId).order('ordem');
  const aulas = (as ?? []) as AulaCompleta[], videoAtivo = envioDeVideoAtivo();
  return <><div className="flex flex-wrap items-center justify-between gap-4"><h1 className="titulo text-4xl">{c.titulo}</h1><p className="flex gap-5 text-sm"><Link className="elo" href={`/cursos/${c.slug}`}>Ver no site</Link><Link className="elo" href={`/painel/cursos/${c.id}/turma`}>Painel da turma</Link></p></div>
    <FormCurso key={`${c.id}-${c.status}`} c={c} {...o} />
    <section className="mt-14"><h2 className="titulo text-3xl">Aulas</h2>
      <div className="mt-5 space-y-3">{aulas.map((a) => <details key={a.id} className="cartao"><summary className="font-bold">{a.ordem}. {a.titulo}<span className="ml-3 text-sm font-normal text-slate-400">{a.aulas_conteudo?.video_id ? 'com vídeo' : 'sem vídeo'}, {a.materiais.length} {a.materiais.length === 1 ? 'material' : 'materiais'}</span></summary>
        <div className="mt-6 space-y-8"><FormAula a={a} cursoId={c.id} ordem={a.ordem} /><EnvioVideo aulaId={a.id} ativo={videoAtivo} />
          <div><h3 className="font-bold">Materiais e referências</h3><ul className="mt-3 divide-y divide-white/10">{a.materiais.map((m) => <li key={m.id} className="flex justify-between gap-4 py-2 text-sm"><span>{m.titulo}{m.url ? ` (${new URL(m.url).hostname})` : ''}</span><form action={apagarMaterial}><input type="hidden" name="id" value={m.id} /><BotaoAcao confirmar="Apagar este material?">Apagar</BotaoAcao></form></li>)}</ul>
            <div className="mt-4 grid gap-6 md:grid-cols-2"><EnvioMaterial aulaId={a.id} /><Formulario acao={salvarLink} limparAoSalvar className="space-y-3"><input type="hidden" name="aula_id" value={a.id} /><label className="rotulo">Título do link<input className="campo" name="titulo" required maxLength={160} /></label><label className="rotulo">Endereço<input className="campo" type="url" name="url" placeholder="https://" required /></label><button className="btn2 mini">Adicionar link</button></Formulario></div></div>
          <form action={apagarAula}><input type="hidden" name="id" value={a.id} /><BotaoAcao confirmar="Apagar a aula, com vídeo, materiais, perguntas e comentários?">Apagar aula</BotaoAcao></form></div></details>)}</div>
      <Dobra className="cartao mt-6" aberto={!aulas.length}><summary className="font-bold text-orange-300">Adicionar aula</summary><div className="mt-6"><FormAula key={aulas.length} cursoId={c.id} ordem={(aulas.at(-1)?.ordem ?? 0) + 1} /></div></Dobra></section>
    <Formulario acao={apagarCurso} confirmar="Apagar o curso inteiro? Não dá para desfazer." className="mt-14"><input type="hidden" name="id" value={c.id} /><button className="elo text-sm">Apagar curso</button></Formulario></>;
}
