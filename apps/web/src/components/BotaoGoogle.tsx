import { entrarComGoogle } from '@/lib/acoes/auth';
import { loginGoogle } from '@/lib/config';
export const BotaoGoogle = ({ proximo }: { proximo: string }) => loginGoogle() ? <><form action={entrarComGoogle}><input type="hidden" name="proximo" value={proximo} /><button className="btn2 w-full">Continuar com Google</button></form><p className="my-6 text-center text-sm text-slate-400">ou com e-mail</p></> : null;
