// Una clase grabada: el enlace de YouTube y sus datos.
//
// Coleccion nueva ("clases"), aparte de usuarios y progresos: aqui no hay nada
// del alumno, solo lo que el profesor va subiendo.
const mongoose = require('mongoose');

const esquemaClase = new mongoose.Schema({
  // Numero de clase. Se puede repetir: una clase larga se sube en varios
  // videos y todos llevan el mismo numero.
  numero: {
    type: Number,
    required: [true, 'el numero de clase es obligatorio'],
    min: [1, 'el numero de clase empieza en 1'],
  },

  // Que video de esa clase es este. Si la clase es un solo video, se queda en 1.
  parte: {
    type: Number,
    required: [true, 'la parte es obligatoria'],
    min: [1, 'la parte empieza en 1'],
    default: 1,
  },

  titulo: {
    type: String,
    required: [true, 'el titulo es obligatorio'],
    trim: true,
  },

  // Enlace del video. Se valida que sea de YouTube al crearlo.
  url: {
    type: String,
    required: [true, 'el enlace del video es obligatorio'],
    trim: true,
  },

  // Los tres opcionales: si se dejan vacios, la web no los pinta
  descripcion: { type: String, trim: true, default: '' },
  fecha: { type: String, trim: true, default: '' },
  duracion: { type: String, trim: true, default: '' },

  // Las clases de ejemplo de la demo: no se pueden editar ni borrar
  demo: { type: Boolean, default: false },

  fechaCreacion: { type: Date, default: Date.now },
});

// Lo que no se puede repetir es la pareja: la parte 2 de la clase 1 solo una vez
esquemaClase.index({ numero: 1, parte: 1 }, { unique: true });

module.exports = mongoose.models.Clase || mongoose.model('Clase', esquemaClase, 'clases');
