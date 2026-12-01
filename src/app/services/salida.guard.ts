import { CanDeactivateFn } from '@angular/router';

// Una pantalla que puede tener algo a medias decide ella si se puede salir:
// es la que sabe si hay respuestas sin corregir y la que pinta el aviso
export interface ConAvisoAlSalir {
  confirmarSalida(): boolean | Promise<boolean>;
}

export const avisarAlSalir: CanDeactivateFn<ConAvisoAlSalir> = (pantalla) =>
  pantalla.confirmarSalida();

// Sin ninguna respuesta no se pierde nada al salir, aunque el reloj ya corra
export function testAMedias(estado: {
  eligiendo: boolean;
  terminado: boolean;
  respondidas: number;
}): boolean {
  return !estado.eligiendo && !estado.terminado && estado.respondidas > 0;
}
