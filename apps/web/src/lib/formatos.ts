const fuso = 'America/Sao_Paulo';
export const data = (d: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: d.length === 10 ? 'UTC' : fuso, day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(d));
export const dataHora = (d: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(d));
/** Valor para <input type="datetime-local"> no horário de Brasília. */
export const campoDataHora = (d: string | null) => (d ? new Date(new Date(d).getTime() - 3 * 3600e3).toISOString().slice(0, 16) : '');
export const deCampoDataHora = (v: string) => (v ? `${v}:00-03:00` : null);
export const ESTADOS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
export const liberado = (d: string | null) => !d || new Date(d) <= new Date();
