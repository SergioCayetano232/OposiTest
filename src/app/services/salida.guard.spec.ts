import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { ConAvisoAlSalir, avisarAlSalir, testAMedias } from './salida.guard';

describe('testAMedias', () => {
  it('avisa con el test empezado y alguna respuesta', () => {
    expect(testAMedias({ eligiendo: false, terminado: false, respondidas: 1 })).toBeTrue();
  });

  it('no avisa si aun no ha respondido nada', () => {
    expect(testAMedias({ eligiendo: false, terminado: false, respondidas: 0 })).toBeFalse();
  });

  it('no avisa mientras elige cuantas preguntas hacer', () => {
    expect(testAMedias({ eligiendo: true, terminado: false, respondidas: 0 })).toBeFalse();
  });

  it('no avisa con el test ya corregido', () => {
    expect(testAMedias({ eligiendo: false, terminado: true, respondidas: 5 })).toBeFalse();
  });
});

describe('avisarAlSalir', () => {
  const ruta = {} as ActivatedRouteSnapshot;
  const estado = {} as RouterStateSnapshot;

  it('deja salir si la pantalla dice que si', () => {
    const pantalla: ConAvisoAlSalir = { confirmarSalida: () => true };
    expect(avisarAlSalir(pantalla, ruta, estado, estado)).toBeTrue();
  });

  it('espera a lo que conteste en el aviso', async () => {
    const pantalla: ConAvisoAlSalir = { confirmarSalida: () => Promise.resolve(false) };
    expect(await avisarAlSalir(pantalla, ruta, estado, estado)).toBeFalse();
  });
});
