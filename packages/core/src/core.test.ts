import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { codigoYoutube, gerarSlug, lerReais, percentual, precisaResponsavel, reais, reaisCampo } from './index';
import { assinaturaValida, calcularValidade, devolucaoEncerraAcesso, situacaoDaAssinatura } from '../../../supabase/functions/_shared/mp';

describe('valores', () => {
  it('lê e mostra reais', () => {
    expect(lerReais('49,00')).toBe(4900); expect(lerReais('R$ 1.234,5')).toBe(123450); expect(lerReais('490')).toBe(49000);
    for (const x of ['', '0', '-5', '49.00', 'abc', '1,234']) expect(lerReais(x)).toBeNull();
    expect(reais(49000)).toBe('R$ 490,00'); expect(reaisCampo(4900)).toBe('49,00');
  });
});
describe('cadastro', () => {
  const hoje = new Date(2027, 0, 4);
  it('exige responsável até 16 anos', () => {
    expect(precisaResponsavel('2010-01-05', hoje)).toBe(true); expect(precisaResponsavel('2010-01-04', hoje)).toBe(false); expect(precisaResponsavel('2020-01-01', hoje)).toBe(true);
  });
  it('gera slug e lê YouTube', () => {
    expect(gerarSlug('Pentatônica Menor & Blues!')).toBe('pentatonica-menor-blues');
    expect(codigoYoutube('https://www.youtube.com/watch?v=UJhs4JX5Wsc&t=1')).toBe('UJhs4JX5Wsc'); expect(codigoYoutube('https://youtu.be/UJhs4JX5Wsc')).toBe('UJhs4JX5Wsc'); expect(codigoYoutube('http://x.com')).toBeNull();
    expect(percentual(3, 4)).toBe(75); expect(percentual(0, 0)).toBe(0);
  });
});
describe('assinatura', () => {
  it('calcula a validade com carência', () => {
    expect(calcularValidade(new Date('2027-01-04T12:00:00Z'), 'mensal').toISOString()).toBe('2027-02-07T12:00:00.000Z');
    expect(calcularValidade(new Date('2027-01-31T12:00:00Z'), 'mensal').toISOString()).toBe('2027-03-03T12:00:00.000Z');
    expect(calcularValidade(new Date('2027-01-04T12:00:00Z'), 'anual').toISOString()).toBe('2028-01-07T12:00:00.000Z');
  });
  it('devolução só encerra o período atual', () => {
    const jan = new Date('2027-01-04T12:00:00Z');
    expect(devolucaoEncerraAcesso('2027-02-07T12:00:00Z', jan, 'mensal')).toBe(true);
    expect(devolucaoEncerraAcesso('2027-03-07T12:00:00Z', jan, 'mensal')).toBe(false);
    expect(devolucaoEncerraAcesso(null, jan, 'mensal')).toBe(false);
  });
  it('só aceita aviso assinado', async () => {
    const v1 = createHmac('sha256', 's3').update('id:abc;request-id:r1;ts:10;').digest('hex');
    const base = { segredo: 's3', cabecalho: `ts=10,v1=${v1}`, requestId: 'r1', dataId: 'ABC' };
    expect(await assinaturaValida(base)).toBe(true);
    expect(await assinaturaValida({ ...base, dataId: 'outro' })).toBe(false);
    expect(await assinaturaValida({ ...base, segredo: '' })).toBe(false);
    expect(await assinaturaValida({ ...base, cabecalho: null })).toBe(false);
  });
  it('traduz a situação', () => { expect(situacaoDaAssinatura('authorized')).toBe('ativa'); expect(situacaoDaAssinatura('cancelled')).toBe('cancelada'); expect(situacaoDaAssinatura('x')).toBe('pendente'); });
});
