import type { Metadata } from 'next';
import { Pagina } from '@/components/Estrutura';
import { EMPRESA } from '@/lib/config';
export const metadata: Metadata = { title: 'Termos de uso' };
const T: [string, string][] = [
  ['Quem oferece', `O Guitarra Master é oferecido por ${EMPRESA.nome}, CNPJ ${EMPRESA.cnpj}, ${EMPRESA.endereco}. Contato: ${EMPRESA.email}.`],
  ['Conta', 'Os dados do cadastro devem ser verdadeiros e a senha é pessoal. Para alunos de até 16 anos, a conta é criada e acompanhada pelo responsável legal.'],
  ['Assinaturas', 'A assinatura mensal libera um curso e a anual libera uma trilha. As duas renovam automaticamente, pelo valor contratado, até serem canceladas em Minha área. O pagamento é processado pelo Mercado Pago.'],
  ['Cancelamento e reembolso', `Você pode cancelar quando quiser; o acesso segue até o fim do período pago. Em até 7 dias da compra, você pode desistir e receber o valor de volta: escreva para ${EMPRESA.email}.`],
  ['Loja', 'Produtos próprios são vendidos e enviados por nós, com preço, frete e prazo mostrados antes do pagamento. Você pode desistir em até 7 dias depois de receber. Produtos marcados como link de afiliado são vendidos e entregues pelo Mercado Livre, pelas regras dele, e podemos receber comissão.'],
  ['Aulas particulares e workshops', 'A aula particular é confirmada pelo professor com data, horário e valor, e pode ser remarcada até 24 horas antes. O plano mensal de aulas particulares renova todo mês até ser cancelado, dá direito à quantidade de aulas informada na contratação e as aulas não marcadas no período não passam para o mês seguinte. A inscrição em workshop é pessoal e depende de vaga.'],
  ['Uso do conteúdo', 'Vídeos, partituras, tablaturas e backing tracks são para estudo de quem assinou. Não é permitido copiar, revender ou publicar o material.'],
  ['Comunidade, anúncios e currículos', 'Quem publica declara ter direito sobre o conteúdo e a autorização de quem aparece nele, continua dono do que criou e permite que o Guitarra Master o mostre no site. Tudo passa por aprovação. Ofertas profissionais respeitam a tabela de cachê indicada no anúncio. O Guitarra Master aproxima os músicos, mas não participa dos acordos entre eles.'],
  ['Convivência', 'Publicações, mensagens e comentários ofensivos, discriminatórios, com propaganda ou que violem direitos de outras pessoas são removidos, e a conta pode ser bloqueada. Qualquer pessoa pode denunciar o que encontrar de errado.'],
  ['Mudanças', 'Se estes termos mudarem de forma importante, avisaremos por e-mail antes de a mudança valer.']];
export default function Termos() { return <Pagina><h1 className="h2">Termos de uso</h1><p className="mt-4 text-sm text-slate-400">Versão de 29/12/2026.</p><div className="mt-8 max-w-3xl space-y-8">{T.map(([t, d]) => <section key={t}><h2 className="text-xl font-bold">{t}</h2><p className="mt-2 leading-relaxed text-slate-300">{d}</p></section>)}</div></Pagina>; }
