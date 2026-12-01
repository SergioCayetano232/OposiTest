import {
  LucideBrain,
  LucideCalculator,
  LucideHandshake,
  LucideHardHat,
  LucideIcon,
  LucideMessageCircle,
  LucidePenLine,
  LucideScale,
  LucideScrollText,
  LucideShieldCheck,
} from '@lucide/angular';

// Una duda comun, tal y como la devuelve el servidor
export interface Duda {
  _id: string;
  tema: string;
  asunto: string;
  respuesta: string;
  fechaCreacion: string;
  demo?: boolean; // de ejemplo: no se puede editar ni borrar
}

// Lo que el panel manda al crear o editar
export type DatosDuda = Pick<Duda, 'tema' | 'asunto' | 'respuesta'>;

// Los temas del desplegable, con su nombre para enseñar y su icono.
// Tienen que coincidir con TEMAS_DUDA de api/_lib/auth.js.
export interface TemaDuda {
  id: string;
  nombre: string;
  icono: LucideIcon;
}

export const TEMAS_DUDA: TemaDuda[] = [
  { id: 'convenio', nombre: 'Convenio Colectivo', icono: LucideScrollText },
  { id: 'prl', nombre: 'Prevención de Riesgos', icono: LucideHardHat },
  { id: 'lengua', nombre: 'Lengua', icono: LucidePenLine },
  { id: 'mates', nombre: 'Matemáticas', icono: LucideCalculator },
  { id: 'igualdad', nombre: 'Plan de Igualdad', icono: LucideScale },
  { id: 'conducta', nombre: 'Código de Conducta', icono: LucideHandshake },
  { id: 'compliance', nombre: 'Manual de Compliance', icono: LucideShieldCheck },
  { id: 'general', nombre: 'Psicotécnico', icono: LucideBrain },
];

// Busca un tema por su id; si no lo encuentra, devuelve uno generico para que
// la pantalla no se quede en blanco por una duda con un tema raro.
export const buscarTema = (id: string): TemaDuda =>
  TEMAS_DUDA.find((t) => t.id === id) ?? { id, nombre: id, icono: LucideMessageCircle };
