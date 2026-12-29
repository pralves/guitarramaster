'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Banner } from '@/lib/tipos';

export function Carrossel({ banners }: { banners: Banner[] }) {
  const [i, setI] = useState(0), [parado, setParado] = useState(false), n = banners.length;
  useEffect(() => {
    if (parado || n < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 7000);
    return () => clearInterval(t);
  }, [parado, n]);
  if (!n) return null;
  return (
    <section aria-roledescription="carrossel" aria-label="Destaques" className="relative w-full overflow-hidden bg-noite" onMouseEnter={() => setParado(true)} onMouseLeave={() => setParado(false)} onFocus={() => setParado(true)}>
      <div className="relative h-[68vw] max-h-[620px] min-h-[400px] w-full md:h-[41.6vw]">
        {banners.map((b, x) => (
          <div key={b.id} aria-hidden={x !== i} inert={x !== i} className={`absolute inset-0 transition-opacity duration-700 ${x === i ? 'opacity-100' : 'opacity-0'}`}>
            <picture>{b.imagem_mobile_url && <source media="(max-width: 767px)" srcSet={b.imagem_mobile_url} />}<img src={b.imagem_url} alt="" className="h-full w-full object-cover object-[68%_30%] md:object-center" loading={x ? 'lazy' : 'eager'} /></picture>
            <div className="absolute inset-0 bg-gradient-to-t from-noite via-noite/50 to-transparent md:bg-gradient-to-r md:from-noite/95 md:via-noite/60" />
            <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[96rem] flex-col items-start px-6 pb-16 md:inset-y-0 md:justify-center md:pb-0 xl:px-12">
              <h2 className="titulo max-w-2xl text-4xl md:max-w-[38vw] md:text-5xl lg:text-6xl xl:text-7xl 2xl:max-w-2xl">{b.titulo}</h2>
              {b.subtitulo && <p className="mt-4 max-w-lg text-base text-slate-200 md:max-w-[36vw] lg:text-lg 2xl:max-w-lg">{b.subtitulo}</p>}
              {b.link && <Link href={b.link} className="btn mt-6">{b.texto_botao || 'Saiba mais'}</Link>}
            </div>
          </div>
        ))}
      </div>
      {n > 1 && <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1">
        {banners.map((b, x) => <button key={b.id} aria-label={`Mostrar ${b.titulo}`} aria-current={x === i} onClick={() => { setI(x); setParado(true); }} className="p-3"><span className={`block h-1.5 rounded-full transition-all ${x === i ? 'w-10 bg-orange-400' : 'w-5 bg-white/40'}`} /></button>)}
      </div>}
    </section>
  );
}
