import type { Metadata } from 'next';
import { Pagina } from '@/components/Estrutura';
import { EMPRESA } from '@/lib/config';
export const metadata: Metadata = { title: 'Termos de uso' };
const T: [string, string][] = [
  ['Quem oferece', `O Guitarra Master é oferecido por ${EMPRESA.nome}, CNPJ ${EMPRESA.cnpj}, ${EMPRESA.endereco}. Contato: ${EMPRESA.email}.`],
  ['Conta', 'Os dados do cadastro devem ser verdadeiros e a senha é pessoal. Para alunos de até 16 anos, a conta é criada e acompanhada pelo responsável legal.'],
  ['Assinaturas', 'A assinatura mensal libera um curso e a anual libera uma trilha. As duas renovam automaticamente, pelo valor contratado, até serem canceladas em Minha área. O pagamento é processado pelo Mercado Pago.'],
  ['Cancelamento e reembolso', `Você pode cancelar quando quiser; o acesso segue até o fim do período pago. Em até 7 dias da compra, você pode desistir e receber o valor de volta: escreva para ${EMPRESA.email}.`],
  ['Uso do conteúdo', 'Vídeos, partituras, tablaturas e backing tracks são para estudo de quem assinou. Não é permitido copiar, revender ou publicar o material.'],
  ['Convivência', 'Comentários ofensivos, discriminatórios, com propaganda ou que violem direitos de outras pessoas são removidos, e a conta pode ser bloqueada. Qualquer pessoa pode denunciar um comentário.'],
  ['Mudanças', 'Se estes termos mudarem de forma importante, avisaremos por e-mail antes de a mudança valer.']];
export default function Termos() { return <Pagina><h1 className="h2">Termos de uso</h1><p className="mt-4 text-sm text-slate-400">Versão de 28/12/2026.</p><div className="mt-8 max-w-3xl space-y-8">{T.map(([t, d]) => <section key={t}><h2 className="text-xl font-bold">{t}</h2><p className="mt-2 leading-relaxed text-slate-300">{d}</p></section>)}</div></Pagina>; }
