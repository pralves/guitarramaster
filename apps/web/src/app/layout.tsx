import '@fontsource-variable/oswald';
import '@fontsource-variable/space-grotesk';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import type { ReactNode } from 'react';
import { Rodape, Topo } from '@/components/Estrutura';
import { indexavel, siteUrl } from '@/lib/config';

export const dynamic = 'force-dynamic';
export const viewport: Viewport = { themeColor: '#06111f' };
export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(siteUrl()), title: { default: 'Guitarra Master | Curso de guitarra com Alexandre Valladão', template: '%s | Guitarra Master' },
    description: 'Cursos de guitarra com Alexandre Valladão. Improvisação e harmonia do Blues ao Jazz usando apenas 2 esquemas fundamentais.',
    openGraph: { type: 'website', locale: 'pt_BR', siteName: 'Guitarra Master', images: ['/images/compartilhar.jpg'] },
    robots: indexavel() ? undefined : { index: false, follow: false },
  };
}
export default function Layout({ children }: { children: ReactNode }) {
  const ga = process.env.GA_ID;
  return (
    <html lang="pt-BR"><body>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-orange-400 focus:p-3 focus:text-orange-950">Ir para o conteúdo</a>
      <Topo /><div id="conteudo">{children}</div><Rodape />
      {ga && <><Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} /><Script id="ga">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');`}</Script></>}
    </body></html>
  );
}
