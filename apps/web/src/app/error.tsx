'use client';
export default function Erro({ reset }: { reset: () => void }) { return <main className="mx-auto max-w-6xl px-6 py-10"><h1 className="h2">Algo saiu do tom</h1><p className="mt-5 text-slate-300">Não conseguimos carregar esta página agora.</p><button onClick={reset} className="btn mt-8">Tentar de novo</button></main>; }
