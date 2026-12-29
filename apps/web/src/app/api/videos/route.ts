import { NextResponse } from 'next/server';
import { sessao } from '@/lib/sessao';
import { envioDeVideoAtivo, prepararEnvio } from '@/lib/video';
export async function POST(req: Request) {
  const { db, perfil } = await sessao();
  if (!perfil || perfil.bloqueado || perfil.papel === 'aluno') return NextResponse.json({ erro: 'Sem permissão.' }, { status: 403 });
  if (!envioDeVideoAtivo()) return NextResponse.json({ erro: 'O envio de vídeos ainda não está configurado.' }, { status: 503 });
  const { aula_id } = await req.json().catch(() => ({}));
  const { data: aula } = await db.from('aulas').select('id,titulo,cursos!inner(professor_id)').eq('id', Number(aula_id) || 0).maybeSingle();
  const dono = (aula?.cursos as unknown as { professor_id: string | null } | undefined)?.professor_id;
  if (!aula || (perfil.papel !== 'admin' && dono !== perfil.id)) return NextResponse.json({ erro: 'Sem permissão para esta aula.' }, { status: 403 });
  try { return NextResponse.json(await prepararEnvio(aula.titulo)); }
  catch (e) { console.error(e); return NextResponse.json({ erro: 'O serviço de vídeo não respondeu.' }, { status: 502 }); }
}
/** Liga o vídeo à aula só depois que o envio terminou. */
export async function PUT(req: Request) {
  const { db, perfil } = await sessao();
  if (!perfil) return NextResponse.json({ erro: 'Sem permissão.' }, { status: 403 });
  const { aula_id, videoId } = await req.json().catch(() => ({}));
  const { error } = await db.from('aulas_conteudo').upsert({ aula_id: Number(aula_id) || 0, video_provedor: 'bunny', video_id: String(videoId), updated_at: new Date().toISOString() });
  return error ? NextResponse.json({ erro: 'Não foi possível salvar o vídeo.' }, { status: 400 }) : NextResponse.json({ ok: true });
}
