// Un apunte en PDF, tal y como lo lista el servidor. El PDF no viene aqui:
// se pide aparte al descargarlo, ya marcado con los datos del alumno.
export interface Apunte {
  _id: string;
  tema: string;
  titulo: string;
  descripcion?: string;
  bytes: number;
  fechaCreacion: string;
}

// Lo que el panel manda al subir uno nuevo. "contenido" es el PDF en base64.
export interface DatosApunte {
  tema: string;
  titulo: string;
  descripcion: string;
  contenido: string;
}
