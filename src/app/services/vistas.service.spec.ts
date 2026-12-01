import { unirVistas } from './vistas.service';

describe('unirVistas', () => {
  it('une las de los dos lados sin repetir', () => {
    const unidas = unirVistas({ lengua: [1, 2, 3] }, { lengua: [3, 4] });
    expect(unidas['lengua'].sort()).toEqual([1, 2, 3, 4]);
  });

  it('no pierde los temas que solo estan en este navegador', () => {
    const unidas = unirVistas({ lengua: [1], mates: [7] }, { lengua: [2] });
    expect(unidas['mates']).toEqual([7]);
  });

  it('mete los temas que solo trae el servidor', () => {
    expect(unirVistas({}, { mixto: [5, 6] })).toEqual({ mixto: [5, 6] });
  });
});
