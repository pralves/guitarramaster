'use client';
import { useEffect, useRef, useState } from 'react';
const NOTAS = ['Dó', 'Dó#', 'Ré', 'Mib', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Sib', 'Si'];
const ESCALAS = { menor: { nome: 'Pentatônica menor', graus: [0, 3, 5, 7, 10] }, blues: { nome: 'Penta blues', graus: [0, 3, 5, 6, 7, 10] }, country: { nome: 'Pentatônica maior', graus: [0, 2, 4, 7, 9] } } as const;
const CORDAS = [64, 59, 55, 50, 45, 40], CASAS = 15;
let audio: AudioContext | undefined;
const contexto = () => { audio ??= new AudioContext(); void audio.resume(); return audio; };
/** Corda dedilhada sintetizada no próprio aparelho, sem baixar nada. */
function tocar(midi: number, atraso = 0) {
  const c = contexto(), f = 440 * 2 ** ((midi - 69) / 12), n = Math.round(c.sampleRate / f), tam = Math.floor(c.sampleRate * 1.6), b = c.createBuffer(1, tam, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  for (let i = n; i < tam; i++) d[i] = (d[i - n]! + d[i - n + 1]!) * 0.4975;
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = 0.5; s.connect(g).connect(c.destination); s.start(c.currentTime + atraso);
}
export function BracoInterativo() {
  const [tom, setTom] = useState(9), [escala, setEscala] = useState<keyof typeof ESCALAS>('menor'), [ativa, setAtiva] = useState(''), graus = ESCALAS[escala].graus as readonly number[];
  const nomes = graus.map((g) => NOTAS[(tom + g) % 12]);
  const ouvir = () => { const base = 40 + ((tom - 4 + 12) % 12), sobe = [...graus.map((g) => base + g), base + 12, ...graus.map((g) => base + 12 + g).slice(1), base + 24]; sobe.forEach((m, i) => tocar(m, i * 0.28)); };
  return <div className="mt-8"><div className="flex flex-wrap items-end gap-4"><label className="rotulo">Tom<select className="campo py-2.5" value={tom} onChange={(e) => setTom(Number(e.target.value))}>{NOTAS.map((n, i) => <option key={n} value={i}>{n}</option>)}</select></label><label className="rotulo">Escala<select className="campo py-2.5" value={escala} onChange={(e) => setEscala(e.target.value as keyof typeof ESCALAS)}>{Object.entries(ESCALAS).map(([v, x]) => <option key={v} value={v}>{x.nome}</option>)}</select></label><button type="button" className="btn2 mini mb-1" onClick={ouvir}>Ouvir a escala</button><p className="mb-2 text-sm text-slate-300" aria-live="polite">Notas: <b className="text-white">{nomes.join(', ')}</b></p></div>
    <div className="mt-6 overflow-x-auto rounded-2xl border border-white/10 bg-[#120c08] p-3" tabIndex={0} role="group" aria-label={`Braço da guitarra, ${ESCALAS[escala].nome} de ${NOTAS[tom]}`}><div className="min-w-[56rem]">{CORDAS.map((c, y) => <div key={c} className="relative grid h-11 items-center" style={{ gridTemplateColumns: `3.2rem repeat(${CASAS}, minmax(0,1fr))` }}><span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 bg-slate-300/70" style={{ height: 1 + y * 0.5 }} />
      {Array.from({ length: CASAS + 1 }, (_, casa) => { const m = c + casa, g = (m - tom + 120) % 12, dentro = graus.includes(g), k = `${y}-${casa}`, blue = escala === 'blues' && g === 6; return <span key={casa} className={`relative flex h-full items-center justify-center ${casa === 0 ? 'border-r-8 border-slate-200' : 'border-r-2 border-slate-500/60'}`}>{dentro && <button type="button" aria-label={`${NOTAS[m % 12]}, corda ${y + 1}, ${casa ? `casa ${casa}` : 'solta'}`} onClick={() => { tocar(m); setAtiva(k); setTimeout(() => setAtiva(''), 250); }} className={`z-10 h-8 w-8 rounded-full text-[0.65rem] font-bold transition-transform ${g === 0 ? 'bg-orange-400 text-orange-950' : blue ? 'bg-sky-400 text-sky-950' : 'bg-white text-slate-950'} ${ativa === k ? 'scale-125' : 'hover:scale-110'}`}>{NOTAS[m % 12]}</button>}</span>; })}</div>)}
      <div aria-hidden className="grid pt-2 text-center text-xs text-slate-400" style={{ gridTemplateColumns: `3.2rem repeat(${CASAS}, minmax(0,1fr))` }}>{Array.from({ length: CASAS + 1 }, (_, i) => <span key={i}>{[3, 5, 7, 9, 12, 15].includes(i) ? i : ''}</span>)}</div></div></div>
    <p className="dica mt-3">Toque nas notas para ouvir. Laranja é a tônica{escala === 'blues' ? ' e azul é a blue note' : ''}. No celular, arraste o braço para o lado.</p></div>;
}
export function Metronomo() {
  const [bpm, setBpm] = useState(72), [liga, setLiga] = useState(false), [tempo, setTempo] = useState(-1), v = useRef(bpm); v.current = bpm;
  useEffect(() => {
    if (!liga) { setTempo(-1); return; }
    const c = contexto(); let prox = c.currentTime + 0.05, n = 0; const espera = new Set<ReturnType<typeof setTimeout>>();
    const t = setInterval(() => { while (prox < c.currentTime + 0.15) { const o = c.createOscillator(), g = c.createGain(), i = n % 4; o.frequency.value = i ? 880 : 1320; g.gain.setValueAtTime(0.4, prox); g.gain.exponentialRampToValueAtTime(0.001, prox + 0.05); o.connect(g).connect(c.destination); o.start(prox); o.stop(prox + 0.06); espera.add(setTimeout(() => setTempo(i), Math.max(0, (prox - c.currentTime) * 1000))); prox += 60 / v.current; n++; } }, 30);
    return () => { clearInterval(t); espera.forEach(clearTimeout); };
  }, [liga]);
  return <div className="cartao"><div className="flex items-center justify-between gap-4"><p className="font-bold">Metrônomo</p><div aria-hidden className="flex gap-2">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-3 w-3 rounded-full ${tempo === i ? (i ? 'bg-white' : 'bg-orange-400') : 'bg-white/20'}`} />)}</div></div><p className="titulo mt-4 text-5xl">{bpm}<span className="ml-2 font-sans text-sm normal-case text-slate-400">bpm</span></p><input type="range" min={40} max={208} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} aria-label="Andamento, em batidas por minuto" className="mt-4 w-full accent-orange-400" /><div className="mt-4 flex flex-wrap gap-3"><button type="button" className="btn mini" onClick={() => setLiga(!liga)}>{liga ? 'Parar' : 'Tocar'}</button><button type="button" className="btn2 mini" onClick={() => setBpm(Math.max(40, bpm - 4))}>-4</button><button type="button" className="btn2 mini" onClick={() => setBpm(Math.min(208, bpm + 4))}>+4</button></div></div>;
}
