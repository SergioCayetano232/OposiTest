// Un test corregido
export interface Intento {
  tema: string;
  fecha: string;
  aciertos: number;
  fallos: number;
  enBlanco: number;
  nota: number;
}

// Con coma decimal, como se escribe aqui: 7,5 y no 7.5. Sirve tambien para los
// puntos del resultado, que pueden salir negativos.
export const formatearNota = (nota: number): string =>
  nota.toLocaleString('es-ES', { maximumFractionDigits: 2 });
