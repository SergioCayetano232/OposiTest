// GET  /api/admin/alumnos -> lista las cuentas
// POST /api/admin/alumnos -> crea una cuenta nueva, ya lista para entrar
const bcrypt = require('bcryptjs');

const conectarMongo = require('../_lib/mongo.js');
const Usuario = require('../_lib/Usuario.js');
const {
  prepararCors,
  exigirAdmin,
  REGEX_PASSWORD,
  CAMPOS_VISIBLES,
  validarDni,
  validarEmailDemo,
  validarDatosCuenta,
} = require('../_lib/auth.js');

// Tope de la demo: cuentas que puede crear el admin de prueba, sin contar las
// dos de prueba. La restauracion de cada noche las borra.
const MAX_CUENTAS_CREADAS = 10;

module.exports = async (req, res) => {
  if (prepararCors(req, res)) return;

  // Solo el admin pasa de aqui
  if (!await exigirAdmin(req, res)) return;

  try {
    await conectarMongo();

    if (req.method === 'GET') return await listar(res);
    if (req.method === 'POST') return await crear(req, res);

    res.status(405).send({ codigo: 14, mensaje: 'metodo no permitido' });
  } catch (error) {
    console.log(`Error en el panel de alumnos: ${error.message}`);
    res.status(500).send({ codigo: 9, mensaje: 'error al acceder a las cuentas' });
  }
};

// Las cuentas, la mas nueva primero
async function listar(res) {
  const alumnos = await Usuario.find({}, CAMPOS_VISIBLES).sort({ fechaCreacion: -1 });
  res.status(200).send({ codigo: 0, mensaje: 'listado de alumnos', alumnos });
}

// Alta de un alumno: la crea el admin, asi que nace verificada
async function crear(req, res) {
  const { email, password, nombre, dni } = req.body ?? {};

  if (!email || !password) {
    return res.status(400).send({ codigo: 1, mensaje: 'faltan el email o la contraseña' });
  }

  const revisadoEmail = validarEmailDemo(email);
  if (revisadoEmail.error) {
    return res.status(400).send({ codigo: 1, mensaje: revisadoEmail.error });
  }

  const revisadoDatos = validarDatosCuenta({ nombre: nombre ?? '', password });
  if (revisadoDatos.error) {
    return res.status(400).send({ codigo: 1, mensaje: revisadoDatos.error });
  }

  const revisadoDni = validarDni(dni);
  if (revisadoDni.error) {
    return res.status(400).send({ codigo: 1, mensaje: revisadoDni.error });
  }

  if (!REGEX_PASSWORD.test(password)) {
    return res.status(400).send({
      codigo: 1,
      mensaje: 'la contraseña debe tener al menos 8 caracteres, con una letra y un numero',
    });
  }

  const emailNormalizado = revisadoEmail.email;

  const creadas = await Usuario.countDocuments({ demo: { $ne: true } });
  if (creadas >= MAX_CUENTAS_CREADAS) {
    return res.status(429).send({
      codigo: 15,
      mensaje: `en la demo se pueden crear como mucho ${MAX_CUENTAS_CREADAS} cuentas: borra alguna antes`,
    });
  }

  const usuarioExistente = await Usuario.findOne({ email: emailNormalizado });
  if (usuarioExistente) {
    return res.status(409).send({ codigo: 2, mensaje: 'ya hay una cuenta con ese email' });
  }

  const alumno = await Usuario.create({
    email: emailNormalizado,
    password: bcrypt.hashSync(password, 10),
    nombre: (nombre ?? '').trim(),
    dni: revisadoDni.dni,
    rol: 'alumno',
    verificado: true,
  });

  res.status(201).send({
    codigo: 0,
    mensaje: `cuenta creada para ${alumno.email}`,
    alumno: {
      _id: alumno._id,
      email: alumno.email,
      nombre: alumno.nombre,
      dni: alumno.dni,
      rol: alumno.rol,
      verificado: alumno.verificado,
      fechaCreacion: alumno.fechaCreacion,
    },
  });
}
