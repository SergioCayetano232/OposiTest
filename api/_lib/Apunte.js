// Un apunte en PDF: el temario que sube el profesor desde el panel.
//
// El PDF se guarda aqui limpio, sin marcar, una sola vez. La marca con el
// nombre y el DNI del alumno se le pone al vuelo en cada descarga, asi que no
// hay una copia guardada por alumno.
const mongoose = require('mongoose');

const esquemaApunte = new mongoose.Schema({
  // Bloque al que pertenece: 'convenio', 'prl', 'lengua'... Se valida contra
  // la lista de TEMAS_DUDA de auth.js, que es la misma de las dudas.
  tema: {
    type: String,
    required: [true, 'hace falta elegir un tema'],
    trim: true,
  },

  titulo: {
    type: String,
    required: [true, 'el titulo es obligatorio'],
    trim: true,
  },

  descripcion: { type: String, trim: true, default: '' },

  // El PDF en si, en base64. Mongo aguanta 16 MB por documento, y ahi entra
  // de sobra un tema de temario. Con "select: false" no viaja al listar:
  // solo se pide a proposito cuando alguien se lo descarga.
  contenido: {
    type: String,
    required: [true, 'hace falta el PDF'],
    select: false,
  },

  // Lo que ocupa el PDF, para poder enseñarlo en el panel sin cargarlo entero
  bytes: { type: Number, default: 0 },

  fechaCreacion: { type: Date, default: Date.now },
});

module.exports = mongoose.models.Apunte || mongoose.model('Apunte', esquemaApunte, 'apuntes');
