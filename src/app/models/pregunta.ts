// Forma que tiene toda pregunta del banco
export interface Pregunta {
  id: number;
  tema: string; // convenio | prl | lengua | mates
  fuente: 'propias' | 'examen'; // origen: preguntas propias o de examen oficial
  enunciado: string;
  opciones: string[];
  correcta: number; // índice de la opción correcta (0, 1 o 2)
  explicacion: string;
  etiqueta?: string; // etiqueta opcional para agrupar preguntas (p. ej. 'igualdad')
  noBarajar?: boolean; // opciones siempre en este orden (p. ej. si una es "las dos son correctas")
}
