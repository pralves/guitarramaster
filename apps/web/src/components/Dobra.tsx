'use client';
import { useState, type ReactNode } from 'react';
/** <details> que só usa o valor inicial: não se fecha sozinho quando a página é atualizada depois de salvar. */
export function Dobra({ aberto, className = 'cartao', children }: { aberto: boolean; className?: string; children: ReactNode }) {
  const [inicial] = useState(aberto);
  return <details className={className} open={inicial}>{children}</details>;
}
