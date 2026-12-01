import { formatearNota } from './intento';

describe('formatearNota', () => {
  it('usa coma decimal', () => {
    expect(formatearNota(7.5)).toBe('7,5');
    expect(formatearNota(0.33)).toBe('0,33');
  });

  it('no pone decimales a las notas redondas', () => {
    expect(formatearNota(10)).toBe('10');
    expect(formatearNota(0)).toBe('0');
  });

  it('deja como mucho dos decimales', () => {
    expect(formatearNota(6.6667)).toBe('6,67');
  });

  it('respeta el signo de los puntos negativos', () => {
    expect(formatearNota(-0.67)).toBe('-0,67');
  });
});
