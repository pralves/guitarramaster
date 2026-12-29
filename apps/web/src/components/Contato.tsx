import Link from 'next/link';
import { escrever } from '@/lib/acoes/comunidade';
import { sessao } from '@/lib/sessao';
import { Formulario } from './Forms';
/** Contato sempre por dentro do site: telefone e e-mail não aparecem. */
export async function Contato({ para, nome, anuncio, volta, disponivel }: { para: string; nome: string; anuncio?: number; volta: string; disponivel: boolean }) {
  const { db, perfil } = await sessao();
  if (!disponivel) return null;
  if (!perfil) return <div className="cartao"><p className="font-bold">Falar com {nome}</p><Link className="btn mini mt-4" href={`/entrar?proximo=${encodeURIComponent(volta)}`}>Entrar para escrever</Link></div>;
  if (perfil.id === para) return <div className="cartao"><p className="font-bold">Isto é seu</p><p className="mt-3"><Link className="elo" href={anuncio ? '/conta/bandas' : '/conta/curriculo'}>Editar</Link></p></div>;
  const { data: posso } = await db.rpc('posso_interagir');
  return <div className="cartao">{posso ? <Formulario acao={escrever} limparAoSalvar><input type="hidden" name="para" value={para} /><input type="hidden" name="anuncio_id" value={anuncio ?? ''} /><label className="rotulo">Mensagem para {nome}<textarea className="campo" name="texto" rows={4} required minLength={2} maxLength={2000} /></label><button className="btn mini mt-4">Enviar</button></Formulario> : <p className="text-sm text-slate-300">As mensagens ficam disponíveis a partir dos 17 anos, com a data de nascimento informada em <Link className="elo" href="/conta">Minha área</Link>.</p>}</div>;
}
