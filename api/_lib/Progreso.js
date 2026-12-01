// Progreso de un alumno: los tests que ha hecho y las preguntas que ya le han
// salido. Un documento por alumno, no uno por intento: son pocos alumnos y asi
// se lee todo de una vez al entrar.
const mongoose = require('mongoose');

// Un test corregido. Coincide con el modelo Intento del Angular.
const esquemaIntento = new mongoose.Schema(
  {
    // que bloque era: 'convenio-propias', 'igualdad', 'simulacro'...
    tema: { type: String, required: true },
    fecha: { type: String, required: true },
    aciertos: { type: Number, required: true },
    fallos: { type: Number, required: true },
    enBlanco: { type: Number, required: true },
    nota: { type: Number, required: true },
  },
  { _id: false }
);

const esquemaProgreso = new mongoose.Schema({
  // A quien pertenece. Guardamos el id y el email: el id es lo que manda,
  // el email es para poder mirarlo a ojo en Atlas sin cruzar colecciones.
  usuario: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
    required: true,
    unique: true,
  },
  email: { type: String, required: true, lowercase: true, trim: true },

  // Historial de tests, del mas antiguo al mas nuevo
  intentos: { type: [esquemaIntento], default: [] },

  // Preguntas ya vistas por bloque: { 'convenio-propias': [14, 15], ... }
  // Map en vez de objeto suelto porque las claves son dinamicas.
  vistas: { type: Map, of: [Number], default: {} },

  actualizado: { type: Date, default: Date.now },
});

module.exports = mongoose.models.Progreso || mongoose.model('Progreso', esquemaProgreso, 'progresos');
