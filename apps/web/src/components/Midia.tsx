'use client';
import { useState } from 'react';
import { supabaseNavegador } from '@/lib/supabase/client';

const TIPOS = {
  video: { mimes: { mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' }, dica: 'MP4, MOV ou WebM, até 50 MB.' },
  audio: { mimes: { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg' }, dica: 'MP3, M4A, WAV ou OGG, até 50 MB.' },
  imagem: { mimes: { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }, dica: 'JPG, PNG ou WebP, até 5 MB.' },
} as const;
/** Envia para a área privada da comunidade. O arquivo só fica público depois da aprovação. */
export function EnvioMidia({ nome, valor, rotulo, tipo }: { nome: string; valor?: string | null; rotulo: string; tipo: keyof typeof TIPOS }) {
  const [caminho, setCaminho] = useState(valor ?? ''), [msg, setMsg] = useState(''), t = TIPOS[tipo], mimes = t.mimes as Record<string, string>;
  async function enviar(arq: File | undefined) {
    if (!arq) return;
    const ext = arq.name.split('.').pop()?.toLowerCase() ?? '', limite = tipo === 'imagem' ? 5 : 50;
    if (!mimes[ext] || arq.size > limite * 1024 * 1024) return setMsg(`Arquivo não aceito. Use ${t.dica}`);
    setMsg('Enviando. Não feche esta página.');
    const db = supabaseNavegador(), { data: { user } } = await db.auth.getUser(), destino = `${user?.id}/${crypto.randomUUID()}.${ext}`;
    const { error } = await db.storage.from('comunidade').upload(destino, arq, { contentType: mimes[ext] });
    if (error) return setMsg('Não foi possível enviar o arquivo.');
    setCaminho(destino); setMsg('Arquivo pronto. Salve para aplicar.');
  }
  return (
    <div>
      <label className="rotulo">{rotulo}<input type="file" accept={Object.keys(mimes).map((x) => `.${x}`).join(',')} className="campo text-sm" onChange={(e) => enviar(e.target.files?.[0])} /></label>
      <input type="hidden" name={nome} value={caminho} />
      <p className="dica" aria-live="polite">{msg || t.dica}</p>
      {caminho && <div className="mt-2 flex items-end gap-3">{tipo === 'imagem' ? <img src={`/api/midia/${caminho}`} alt="" className="h-20 w-20 rounded-lg object-cover" /> : <span className="selo">Arquivo enviado</span>}<button type="button" className="elo text-xs" onClick={() => setCaminho('')}>Remover</button></div>}
    </div>
  );
}
