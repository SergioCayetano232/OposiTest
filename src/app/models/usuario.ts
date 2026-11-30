// Los datos del usuario que guardamos en la sesion
export interface Usuario {
  email: string;
  rol?: 'alumno' | 'admin';
  nombre?: string;
}

// Un alumno tal y como lo lista el panel de admin
export interface Alumno {
  _id: string;
  email: string;
  nombre: string;
  dni: string; // tapado (***12345X), para la marca de agua de los apuntes
  rol: 'alumno' | 'admin';
  verificado: boolean;
  demo?: boolean; // cuenta de prueba: no se puede cambiar ni borrar
  fechaCreacion: string;
}

// Forma de las respuestas que devuelve el backend
export interface RespuestaAuth {
  codigo: number;
  mensaje: string;
  token?: string;
  usuario?: Usuario;
}
