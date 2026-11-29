// El calendario de estudio de un alumno con una flashcard.
//
// Es privado de cada alumno y no se le envia a nadie mas. Las fechas son dias
// ('2026-11-08') en hora de España, para que el "mañana" sea el de verdad.
const mongoose = require('mongoose');

const esquemaRepaso = new mongoose.Schema({
  usuario: { type: String, required: true },
  tarjeta: { type: mongoose.Schema.Types.ObjectId, required: true },

  // 0 = no se la sabe. Cada acierto a tiempo sube un nivel y alarga la espera
  nivel: { type: Number, default: 0 },

  // Dia en el que vuelve a tocar
  proximo: { type: String, required: true },
});

esquemaRepaso.index({ usuario: 1, tarjeta: 1 }, { unique: true });

module.exports =
  mongoose.models.RepasoFlashcard ||
  mongoose.model('RepasoFlashcard', esquemaRepaso, 'repasosflashcards');
