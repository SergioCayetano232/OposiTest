// Una duda comun: la pregunta que repiten los alumnos y su respuesta.
//
// Las escribe el profesor desde el panel; los alumnos solo las leen. No es un
// foro: aqui no escribe nadie mas, asi que no hay nada que moderar.
const mongoose = require('mongoose');

const esquemaDuda = new mongoose.Schema({
  // Bloque al que pertenece: 'convenio', 'prl', 'lengua'... Se valida contra
  // la lista de TEMAS_DUDA de auth.js.
  tema: {
    type: String,
    required: [true, 'hace falta elegir un tema'],
    trim: true,
  },

  // El titulo de la duda, lo que se ve plegado
  asunto: {
    type: String,
    required: [true, 'el asunto es obligatorio'],
    trim: true,
  },

  // La explicacion. Se guarda tal cual la escribe el profesor, con sus saltos
  // de linea; la web ya se encarga de pintarlos.
  respuesta: {
    type: String,
    required: [true, 'la respuesta es obligatoria'],
    trim: true,
  },

  // Las dudas de ejemplo de la demo: no se pueden editar ni borrar
  demo: { type: Boolean, default: false },

  fechaCreacion: { type: Date, default: Date.now },
});

module.exports = mongoose.models.Duda || mongoose.model('Duda', esquemaDuda, 'dudas');
