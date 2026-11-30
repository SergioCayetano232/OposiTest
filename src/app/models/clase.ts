// Un video de una clase grabada, tal y como lo devuelve el servidor.
// Los videos de una misma clase comparten "numero" y se ordenan por "parte".
export interface Clase {
  _id: string;
  numero: number;
  parte: number;
  titulo: string;
  url: string;
  descripcion?: string;
  fecha?: string;
  duracion?: string;
  demo?: boolean; // de ejemplo: no se puede editar ni borrar
}

// Lo que el panel manda al crear o editar (aun sin _id)
export type DatosClase = Omit<Clase, '_id' | 'demo'>;

// Una clase con todos sus videos dentro, que es como la ve el alumno
export interface ClaseAgrupada {
  numero: number;
  partes: Clase[];
}

// Junta los videos sueltos del servidor en clases. Ya vienen ordenados, pero
// se ordena igualmente por si algun dia el servidor los manda de otra forma.
export const agruparPorClase = (clases: Clase[]): ClaseAgrupada[] => {
  const porNumero = new Map<number, Clase[]>();

  for (const clase of clases) {
    const partes = porNumero.get(clase.numero) ?? [];
    partes.push(clase);
    porNumero.set(clase.numero, partes);
  }

  return [...porNumero.entries()]
    .sort(([a], [b]) => a - b)
    .map(([numero, partes]) => ({
      numero,
      partes: partes.sort((a, b) => a.parte - b.parte),
    }));
};
