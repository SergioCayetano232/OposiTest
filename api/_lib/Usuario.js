// Modelo de usuario. Es el mismo de backend/modelos, pero preparado para
// serverless: si la maquina ya cargo el modelo antes, lo reutiliza en vez de
// declararlo otra vez (Mongoose protesta si lo defines dos veces).
const mongoose = require('mongoose');

const esquemaUsuario = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'el email es obligatorio'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[^@\s]+@[^@\s]+\.[^@\s]+$/, 'el formato del email no es valido'],
  },

  // Guardada siempre hasheada con bcrypt, nunca en texto plano
  password: {
    type: String,
    required: [true, 'la contraseña es obligatoria'],
  },

  // Las cuentas que crea el admin nacen ya verificadas
  verificado: {
    type: Boolean,
    default: false,
  },

  // "alumno" es lo normal; "admin" es quien puede dar de alta a los demas
  rol: {
    type: String,
    enum: ['alumno', 'admin'],
    default: 'alumno',
  },

  // Nombre para reconocer al alumno en el panel (opcional)
  nombre: {
    type: String,
    trim: true,
    default: '',
  },

  // DNI tapado (***12345X) para la marca de agua de los apuntes. Va opcional
  // porque las cuentas antiguas se crearon sin el y se va rellenando luego.
  // Nunca se guarda entero: si se filtrara un PDF, no sale el DNI completo.
  dni: {
    type: String,
    trim: true,
    uppercase: true,
    default: '',
  },

  // Las dos cuentas de prueba de la demo. Se entra en ellas con un boton, sin
  // contraseña, y el panel no deja ni borrarlas ni cambiarlas.
  demo: {
    type: Boolean,
    default: false,
  },

  fechaCreacion: {
    type: Date,
    default: Date.now,
  },
});

// models.Usuario ya existe si esta maquina atendio otra peticion antes
module.exports = mongoose.models.Usuario || mongoose.model('Usuario', esquemaUsuario, 'usuarios');
