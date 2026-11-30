// PATCH  /api/admin/alumno/:id -> le cambia la contraseña, el nombre o el DNI
// DELETE /api/admin/alumno/:id -> borra la cuenta
//
// Las dos cuentas de prueba de la demo no se pueden cambiar ni borrar: son por
// las que entra todo el mundo.
const bcrypt = require('bcryptjs');

const conectarMongo = require('../../_lib/mongo.js');
const Usuario = require('../../_lib/Usuario.js');
const {
  prepararCors,
  exigirAdmin,
  REGEX_PASSWORD,
  validarDni,
  validarDatosCuenta,
} = require('../../_lib/auth.js');

module.exports = async (req, res) => {
  if (prepararCors(req, res)) return;

  // Solo el admin pasa de aqui
  const admin = await exigirAdmin(req, res);
  if (!admin) return;

  // El id llega en la ruta: /api/admin/alumno/loquesea
  const { id } = req.query;

  try {
    await conectarMongo();

    if (req.method === 'PATCH') return await editar(req, res, id);
    if (req.method === 'DELETE') return await borrar(res, id, admin);

    res.status(405).send({ codigo: 14, mensaje: 'metodo no permitido' });
  } catch (error) {
    console.log(`Error al modificar la cuenta: ${error.message}`);
    res.status(500).send({ codigo: 9, mensaje: 'error al modificar la cuenta' });
  }
};

// Cambia solo lo que llega en la peticion: si el admin manda el DNI, se le
// pone el DNI y no se toca ni la contraseña ni el nombre que ya tenia.
async function editar(req, res, id) {
  const { password, nombre, dni } = req.body ?? {};

  const alumno = await Usuario.findById(id);
  if (!alumno) {
    return res.status(404).send({ codigo: 12, mensaje: 'esa cuenta no existe' });
  }

  if (alumno.demo) return rechazarPrueba(res);

  const revisado = validarDatosCuenta({ nombre, password });
  if (revisado.error) {
    return res.status(400).send({ codigo: 1, mensaje: revisado.error });
  }

  const cambios = [];

  if (password !== undefined) {
    if (!REGEX_PASSWORD.test(password)) {
      return res.status(400).send({
        codigo: 1,
        mensaje: 'la contraseña debe tener al menos 8 caracteres, con una letra y un numero',
      });
    }
    alumno.password = bcrypt.hashSync(password, 10);
    cambios.push('contraseña');
  }

  if (nombre !== undefined) {
    alumno.nombre = nombre.trim();
    cambios.push('nombre');
  }

  if (dni !== undefined) {
    const revisado = validarDni(dni);
    if (revisado.error) {
      return res.status(400).send({ codigo: 1, mensaje: revisado.error });
    }
    alumno.dni = revisado.dni;
    cambios.push('DNI');
  }

  if (!cambios.length) {
    return res.status(400).send({ codigo: 1, mensaje: 'no has cambiado nada' });
  }

  await alumno.save();

  res.status(200).send({
    codigo: 0,
    mensaje: `${cambios.join(' y ')} de ${alumno.email} al dia`,
    alumno: {
      _id: alumno._id,
      email: alumno.email,
      nombre: alumno.nombre,
      dni: alumno.dni,
      rol: alumno.rol,
      verificado: alumno.verificado,
      demo: alumno.demo,
      fechaCreacion: alumno.fechaCreacion,
    },
  });
}

async function borrar(res, id, admin) {
  // Que un admin no se borre a si mismo y nos quedemos sin panel
  if (id === admin.idUsuario) {
    return res.status(400).send({ codigo: 13, mensaje: 'no puedes borrar tu propia cuenta' });
  }

  // El filtro deja fuera las cuentas de prueba en la misma operacion que borra
  const alumno = await Usuario.findOneAndDelete({ _id: id, demo: { $ne: true } });
  if (!alumno) {
    if (await Usuario.exists({ _id: id })) return rechazarPrueba(res);
    return res.status(404).send({ codigo: 12, mensaje: 'esa cuenta no existe' });
  }

  res.status(200).send({ codigo: 0, mensaje: `cuenta de ${alumno.email} borrada` });
}

function rechazarPrueba(res) {
  return res.status(403).send({
    codigo: 16,
    mensaje: 'en la demo no se pueden cambiar ni borrar las cuentas de prueba',
  });
}
