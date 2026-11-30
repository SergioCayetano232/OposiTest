// Una flashcard grupal: la escribe un alumno y la revisa el profesor.
//
// Solo texto. Mientras el profesor no la verifica se enseña con la etiqueta de
// pendiente, para que nadie la dé por buena antes de tiempo.
const mongoose = require('mongoose');

const esquemaFlashcard = new mongoose.Schema({
  // Bloque del temario: se valida contra la lista TEMAS_DUDA de auth.js
  tema: { type: String, required: true, trim: true },

  // La cara que se ve primero: el concepto o la pregunta
  frente: { type: String, required: true, trim: true },

  // La cara de atras: la explicacion o la respuesta
  dorso: { type: String, required: true, trim: true },

  estado: { type: String, enum: ['pendiente', 'verificada'], default: 'pendiente' },

  // Id de quien la creo. No se envia a la web: las tarjetas son anonimas
  autor: { type: String, required: true },

  // Ids de quien ha votado. Tampoco se envian: la web solo recibe los totales
  votosArriba: { type: [String], default: [] },
  votosAbajo: { type: [String], default: [] },

  // Las tarjetas de ejemplo de la demo: no se pueden borrar
  demo: { type: Boolean, default: false },

  fechaCreacion: { type: Date, default: Date.now },
});

module.exports =
  mongoose.models.Flashcard || mongoose.model('Flashcard', esquemaFlashcard, 'flashcards');
