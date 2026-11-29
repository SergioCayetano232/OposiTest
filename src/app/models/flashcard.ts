export type EstadoFlashcard = 'pendiente' | 'verificada';
export type VotoFlashcard = 'arriba' | 'abajo' | 'ninguno';
export type RespuestaEstudio = 'sabida' | 'no-sabida';

// El calendario de estudio del alumno con esa tarjeta
export interface RepasoFlashcard {
  nivel: number; // 0 = no se la sabe
  dias: number; // dias que faltan; 0 o menos significa que ya le toca
}

// Una flashcard grupal tal y como la devuelve el servidor
export interface Flashcard {
  _id: string;
  tema: string;
  frente: string;
  dorso: string;
  estado: EstadoFlashcard;
  fechaCreacion: string;
  arriba: number;
  abajo: number;
  miVoto: VotoFlashcard;
  esMia: boolean; // la ha creado quien la está viendo: no puede votarla
  repaso: RepasoFlashcard | null; // null = todavía no la ha estudiado
}

// Lo que manda la web al crear una tarjeta
export type DatosFlashcard = Pick<Flashcard, 'tema' | 'frente' | 'dorso'>;

// Tienen que coincidir con los topes de api/flashcards.js
export const MAX_FRENTE = 300;
export const MAX_DORSO = 800;
