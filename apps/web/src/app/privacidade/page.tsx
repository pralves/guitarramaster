import type { Metadata } from 'next';
import { Pagina } from '@/components/Estrutura';
import { EMPRESA } from '@/lib/config';
export const metadata: Metadata = { title: 'Política de privacidade' };
const T: [string, string][] = [
  ['Responsável pelos dados', `${EMPRESA.nome}, CNPJ ${EMPRESA.cnpj}. Pedidos sobre dados pessoais: ${EMPRESA.email}.`],
  ['O que guardamos', 'Nome, e-mail, data de nascimento, nome do responsável quando houver, telefone, estado e instrumento, se informados. Também progresso nas aulas, perguntas, comentários, notas, assinaturas e pedidos, com o endereço de entrega. Se você usar a comunidade: publicações, anúncios, currículo musical e mensagens.'],
  ['O que fica público', 'Publicações, anúncios e currículos aprovados, com o nome artístico ou o primeiro nome. Telefone, e-mail e endereço nunca aparecem. Mensagens são lidas só por quem participa da conversa; o administrador vê apenas a mensagem denunciada.'],
  ['Para que usamos', 'Para dar acesso às aulas, responder perguntas, cobrar assinaturas, cumprir obrigações legais e, somente com a sua autorização, enviar novidades.'],
  ['Com quem compartilhamos', 'Com os serviços que fazem o site funcionar: Supabase (banco de dados), Mercado Pago (pagamentos), Bunny e YouTube (vídeos), Zoom (aulas ao vivo), Hostinger (servidor e e-mail) e Google (medição de visitas e login, quando usado). Não vendemos dados. O número do cartão não passa pelo nosso servidor.'],
  ['Crianças e adolescentes', 'Contas de até 16 anos dependem do responsável, não publicam, não anunciam, não trocam mensagens com outros usuários e não recebem publicidade direcionada.'],
  ['Seus direitos', `Você pode ver e corrigir seus dados em Minha área, e pedir cópia ou exclusão pelo e-mail ${EMPRESA.email}. Registros de pagamento são mantidos pelo prazo exigido em lei.`]];
export default function Privacidade() { return <Pagina><h1 className="h2">Política de privacidade</h1><p className="mt-4 text-sm text-slate-400">Versão de 29/12/2026.</p><div className="mt-8 max-w-3xl space-y-8">{T.map(([t, d]) => <section key={t}><h2 className="text-xl font-bold">{t}</h2><p className="mt-2 leading-relaxed text-slate-300">{d}</p></section>)}</div></Pagina>; }
