import type { Metadata } from 'next';
import Link from 'next/link';
import { Pagina } from '@/components/Estrutura';
import { BotaoAcao, Formulario } from '@/components/Forms';
import { Denunciar, Titulo, Voltar } from '@/components/Secoes';
import { bloquearPessoa, escrever } from '@/lib/acoes/comunidade';
import { dataHora } from '@/lib/formatos';
import { exigirLogin } from '@/lib/sessao';
export const metadata: Metadata = { title: 'Mensagens' };
type Conversa = { pessoa: string; nome: string; ultima: string; quando: string; novas: number };
type M = { id: number; de_id: string; texto: string; created_at: string; anuncios: { id: number; titulo: string } | null };
export default async function Mensagens({ searchParams }: { searchParams: Promise<{ com?: string }> }) {
  const { db, perfil } = await exigirLogin(), { com } = await searchParams, { data } = await db.rpc('minhas_conversas'), cs = (data ?? []) as Conversa[], atual = cs.find((c) => c.pessoa === com);
  if (!atual) return <Pagina><Titulo titulo="Mensagens">Conversas com músicos de Bandas e músicos. Seu telefone e seu e-mail não aparecem.</Titulo>{cs.length ? <ul className="mt-8 divide-y divide-white/10 border-y border-white/10">{cs.map((c) => <li key={c.pessoa}><Link href={`/conta/mensagens?com=${c.pessoa}`} className="flex justify-between gap-6 py-5 hover:text-orange-300"><span className="min-w-0"><b>{c.nome}</b>{Number(c.novas) > 0 && <span className="ml-3 text-sm text-orange-300">{c.novas} {Number(c.novas) === 1 ? 'nova' : 'novas'}</span>}<span className="mt-1 block truncate text-sm text-slate-300">{c.ultima}</span></span><span className="shrink-0 text-sm text-slate-400">{dataHora(c.quando)}</span></Link></li>)}</ul> : <p className="cartao mt-8 text-slate-300">Nenhuma mensagem ainda.</p>}</Pagina>;
  const [{ data: ms }, { data: b }] = await Promise.all([db.from('mensagens').select('id,de_id,texto,created_at,anuncios(id,titulo)').or(`and(de_id.eq.${perfil.id},para_id.eq.${atual.pessoa}),and(de_id.eq.${atual.pessoa},para_id.eq.${perfil.id})`).order('created_at', { ascending: false }).limit(100), db.from('bloqueios').select('bloqueado_id').eq('bloqueado_id', atual.pessoa).maybeSingle(), db.rpc('ler_conversa', { p_pessoa: atual.pessoa })]);
  return <Pagina><Voltar href="/conta/mensagens">Mensagens</Voltar><div className="mt-4 flex flex-wrap items-end justify-between gap-4"><h1 className="titulo text-4xl">{atual.nome}</h1><form action={bloquearPessoa}><input type="hidden" name="pessoa" value={atual.pessoa} /><input type="hidden" name="bloqueada" value={b ? '1' : '0'} /><BotaoAcao confirmar={b ? undefined : 'Bloquear esta pessoa? Vocês deixam de trocar mensagens.'}>{b ? 'Desbloquear' : 'Bloquear'}</BotaoAcao></form></div>
    <ol className="mt-8 max-w-3xl space-y-4">{((ms ?? []) as unknown as M[]).reverse().map((m) => <li key={m.id} className={`max-w-[85%] rounded-2xl p-4 ${m.de_id === perfil.id ? 'ml-auto bg-orange-400/15' : 'bg-white/5'}`}>{m.anuncios && <p className="mb-2 text-xs text-slate-300">Sobre <Link className="elo" href={`/bandas/${m.anuncios.id}`}>{m.anuncios.titulo}</Link></p>}<p className="whitespace-pre-line">{m.texto}</p><p className="mt-2 text-xs text-slate-400">{m.de_id === perfil.id ? 'Você' : atual.nome}, {dataHora(m.created_at)}</p>{m.de_id !== perfil.id && <Denunciar tipo="mensagem" id={m.id} />}</li>)}</ol>
    {b ? <p className="mt-8 text-slate-300">Você bloqueou esta pessoa.</p> : <Formulario acao={escrever} limparAoSalvar className="mt-8 max-w-3xl"><input type="hidden" name="para" value={atual.pessoa} /><label className="rotulo">Responder<textarea className="campo" name="texto" rows={3} required minLength={2} maxLength={2000} /></label><button className="btn mini mt-4">Enviar</button></Formulario>}</Pagina>;
}
