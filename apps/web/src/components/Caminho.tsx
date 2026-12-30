'use client';
import Link from 'next/link';
import { useState } from 'react';
/** Três perguntas curtas para o visitante não ter de decifrar o catálogo. */
const P = [
  { t: 'Há quanto tempo você toca?', o: [['zero', 'Estou começando'], ['meio', 'Toco, mas travei'], ['longo', 'Toco há anos']] },
  { t: 'O que você mais quer agora?', o: [['base', 'Uma base sólida'], ['solo', 'Improvisar e solar'], ['harmonia', 'Entender harmonia'], ['banda', 'Tocar com outras pessoas']] },
  { t: 'Como prefere estudar?', o: [['ritmo', 'No meu ritmo'], ['prof', 'Com o professor ao vivo']] },
] as const;
export function Caminho({ solo }: { solo?: { titulo: string; href: string } }) {
  const [r, setR] = useState<string[]>([]), i = r.length;
  if (i < 3) { const q = P[i]!; return <div className="cartao mt-8 p-6 md:p-10"><p className="text-sm text-slate-300" aria-live="polite">Pergunta {i + 1} de 3</p><p className="mt-2 text-2xl font-bold">{q.t}</p><div className="mt-6 flex flex-wrap gap-3">{q.o.map(([v, t]) => <button key={v} type="button" className="btn2 normal-case tracking-normal" onClick={() => setR([...r, v])}>{t}</button>)}</div>{i > 0 && <button type="button" className="elo mt-6 text-sm" onClick={() => setR(r.slice(0, -1))}>Voltar</button>}</div>; }
  const [tempo, quero, como] = r;
  const s = como === 'prof' ? { t: 'Aula particular', d: 'Você conta o objetivo, escolhe o horário e o professor monta a aula em cima disso.', h: '#particulares', b: 'Ver horários e pedir aula' }
    : quero === 'solo' && tempo !== 'zero' && solo ? { t: solo.titulo, d: 'Os esquemas da escala que sustenta o blues e o rock, com frases prontas para tocar e transformar.', h: solo.href, b: 'Ver o curso' }
    : { t: 'Minicurso grátis', d: tempo === 'zero' ? 'Quatro aulas para começar com a mão certa, sem pagar nada.' : 'Quatro aulas que revisam os conceitos do método. É o ponto de partida para os cursos seguintes.', h: '/cursos/minicurso', b: 'Começar o minicurso' };
  return <div className="cartao mt-8 border-orange-400/60 p-6 md:p-10" role="status"><p className="text-sm text-slate-300">Sugestão para você</p><p className="titulo mt-3 text-4xl">{s.t}</p><p className="mt-3 max-w-xl leading-relaxed text-slate-200">{s.d}</p>{quero === 'harmonia' && como !== 'prof' && <p className="mt-3 max-w-xl text-slate-300">Os cursos da trilha de Harmonia estão no calendário abaixo.</p>}{quero === 'banda' && <p className="mt-3 max-w-xl text-slate-300">Enquanto estuda, publique seu currículo em <Link className="elo" href="/bandas">Bandas e músicos</Link>.</p>}<div className="mt-6 flex flex-wrap items-center gap-5"><Link className="btn" href={s.h}>{s.b}</Link><button type="button" className="elo text-sm" onClick={() => setR([])}>Refazer</button></div></div>;
}
