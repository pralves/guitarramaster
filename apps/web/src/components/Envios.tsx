'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as tus from 'tus-js-client';
import { supabaseNavegador } from '@/lib/supabase/client';

export function EnvioImagem({ nome, valor, rotulo, dica, obrigatoria }: { nome: string; valor?: string | null; rotulo: string; dica?: string; obrigatoria?: boolean }) {
  const [url, setUrl] = useState(valor ?? ''), [msg, setMsg] = useState('');
  async function enviar(arq: File | undefined) {
    if (!arq) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(arq.type) || arq.size > 5 * 1024 * 1024) return setMsg('Use JPG, PNG ou WebP de até 5 MB.');
    setMsg('Enviando…');
    const db = supabaseNavegador(), { data: { user } } = await db.auth.getUser();
    const caminho = `${user?.id}/${crypto.randomUUID()}.${arq.type.split('/')[1]}`;
    const { error } = await db.storage.from('imagens').upload(caminho, arq, { contentType: arq.type });
    if (error) return setMsg('Não foi possível enviar a imagem.');
    setUrl(db.storage.from('imagens').getPublicUrl(caminho).data.publicUrl); setMsg('Imagem pronta. Salve para aplicar.');
  }
  return (
    <div>
      <label className="rotulo">{rotulo}{obrigatoria ? ' *' : ''}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="campo text-sm" onChange={(e) => enviar(e.target.files?.[0])} /></label>
      <input type="hidden" name={nome} value={url} />
      <p className="dica" aria-live="polite">{msg || dica}</p>
      {url && <div className="mt-2 flex items-end gap-3"><img src={url} alt="" className="h-20 rounded-lg object-cover" /><button type="button" className="elo text-xs" onClick={() => setUrl('')}>Remover</button></div>}
    </div>
  );
}

const MIMES: Record<string, string> = { pdf: 'application/pdf', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', zip: 'application/zip' };
export function EnvioMaterial({ aulaId }: { aulaId: number }) {
  const [msg, setMsg] = useState(''), campo = useRef<HTMLInputElement>(null), router = useRouter();
  async function enviar(arq: File | undefined) {
    if (!arq) return;
    const ext = arq.name.split('.').pop()?.toLowerCase() ?? '', tipo = MIMES[ext];
    if (!tipo || arq.size > 50 * 1024 * 1024) return setMsg('Use PDF, MP3, M4A, WAV, PNG, JPG ou ZIP de até 50 MB.');
    setMsg('Enviando…');
    const db = supabaseNavegador(), caminho = `${aulaId}/${crypto.randomUUID()}.${ext}`;
    const up = await db.storage.from('materiais').upload(caminho, arq, { contentType: tipo });
    const titulo = arq.name.replace(/\.[^.]+$/, '').slice(0, 160).padEnd(2, ' ');
    const r = up.error ?? (await db.from('materiais').insert({ aula_id: aulaId, tipo: 'arquivo', titulo, caminho })).error;
    if (campo.current) campo.current.value = '';
    setMsg(r ? 'Não foi possível enviar o arquivo.' : 'Material adicionado.');
    if (!r) router.refresh();
  }
  return <div><label className="rotulo">Enviar arquivo<input ref={campo} type="file" accept=".pdf,.mp3,.m4a,.wav,.png,.jpg,.jpeg,.zip" className="campo text-sm" onChange={(e) => enviar(e.target.files?.[0])} /></label><p className="dica" aria-live="polite">{msg || 'PDF, tablatura, backing track ou ZIP, até 50 MB.'}</p></div>;
}

export function EnvioVideo({ aulaId, ativo }: { aulaId: number; ativo: boolean }) {
  const [msg, setMsg] = useState(''), router = useRouter();
  if (!ativo) return <p className="dica">O envio de vídeo abre assim que a conta do Bunny for configurada. Enquanto isso, use um link do YouTube não listado.</p>;
  async function enviar(arq: File | undefined) {
    if (!arq) return;
    if (!arq.type.startsWith('video/')) return setMsg('Escolha um arquivo de vídeo.');
    setMsg('Preparando…');
    const r = await fetch('/api/videos', { method: 'POST', body: JSON.stringify({ aula_id: aulaId }) }), d = await r.json();
    if (!r.ok) return setMsg(d.erro);
    new tus.Upload(arq, {
      endpoint: 'https://video.bunnycdn.com/tusupload', retryDelays: [0, 3000, 10000, 30000, 60000],
      headers: { AuthorizationSignature: d.assinatura, AuthorizationExpire: String(d.expira), VideoId: d.videoId, LibraryId: String(d.biblioteca) },
      metadata: { filetype: arq.type, title: arq.name },
      onProgress: (a, b) => setMsg(`Enviando ${Math.round((a / b) * 100)}%. Não feche esta página.`),
      onError: () => setMsg('O envio foi interrompido. Tente de novo.'),
      onSuccess: async () => {
        const p = await fetch('/api/videos', { method: 'PUT', body: JSON.stringify({ aula_id: aulaId, videoId: d.videoId }) });
        setMsg(p.ok ? 'Vídeo enviado. A conversão leva alguns minutos.' : 'O vídeo subiu, mas não foi ligado à aula. Tente de novo.');
        if (p.ok) router.refresh();
      },
    }).start();
  }
  return <div><label className="rotulo">Enviar vídeo gravado<input type="file" accept="video/*" className="campo text-sm" onChange={(e) => enviar(e.target.files?.[0])} /></label><p className="dica" aria-live="polite">{msg}</p></div>;
}
