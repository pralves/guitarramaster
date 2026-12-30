import { permanentRedirect } from 'next/navigation';
/** A página foi unida a Cursos; o endereço antigo continua valendo. */
export default function AulasParticulares(): never { permanentRedirect('/cursos#particulares'); }
