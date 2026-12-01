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

// Lo que el panel cambia de una cuenta. Lo que no viene se queda como estaba.
export interface CambiosAlumno {
  nombre?: string;
  dni?: string;
  password?: string;
}

export type ErroresAlumno = Partial<Record<keyof CambiosAlumno, string>>;

// Las mismas reglas que aplica la API (api/_lib/auth.js), para avisar antes de enviar
const MAX_NOMBRE = 80;
const MAX_PASSWORD = 72;
const REGEX_PASSWORD = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
const REGEX_DNI_TAPADO = /^\*{3}\d{5}[A-Z]$/;

// Compara el formulario de edicion con la cuenta y se queda solo con lo que
// cambia, ya limpio. La contraseña vacia es "no la cambio".
export function revisarCambiosAlumno(
  alumno: Alumno,
  formulario: { nombre: string; dni: string; password: string }
): { cambios: CambiosAlumno; errores: ErroresAlumno } {
  const cambios: CambiosAlumno = {};
  const errores: ErroresAlumno = {};

  const nombre = formulario.nombre.trim();
  if (nombre.length > MAX_NOMBRE) {
    errores.nombre = `El nombre no puede pasar de ${MAX_NOMBRE} caracteres.`;
  } else if (nombre !== (alumno.nombre ?? '')) {
    cambios.nombre = nombre;
  }

  const dni = formulario.dni.trim().toUpperCase();
  if (dni && !REGEX_DNI_TAPADO.test(dni)) {
    errores.dni = 'Escríbelo tapado, con el formato ***12345X.';
  } else if (dni !== (alumno.dni ?? '')) {
    cambios.dni = dni;
  }

  const password = formulario.password;
  if (password.length > MAX_PASSWORD) {
    errores.password = `La contraseña no puede pasar de ${MAX_PASSWORD} caracteres.`;
  } else if (password && !REGEX_PASSWORD.test(password)) {
    errores.password = 'Tiene que tener al menos 8 caracteres, con una letra y un número.';
  } else if (password) {
    cambios.password = password;
  }

  return { cambios, errores };
}

// Contraseña facil de leer y dictar, con letras y numeros. Sin la l ni la o,
// ni el 0 ni el 1, que se confunden entre si.
export function generarPassword(): string {
  const letras = 'abcdefghijkmnpqrstuvwxyz';
  const numeros = '23456789';
  let clave = '';
  for (let i = 0; i < 6; i++) {
    clave += letras[Math.floor(Math.random() * letras.length)];
  }
  for (let i = 0; i < 3; i++) {
    clave += numeros[Math.floor(Math.random() * numeros.length)];
  }
  return clave;
}

// Forma de las respuestas que devuelve el backend
export interface RespuestaAuth {
  codigo: number;
  mensaje: string;
  token?: string;
  usuario?: Usuario;
}
