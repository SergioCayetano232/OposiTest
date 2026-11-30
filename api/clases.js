// GET  /api/clases -> lista las clases (cualquiera con sesion)
// POST /api/clases -> crea una clase nueva (solo admin)
const conectarMongo = require('./_lib/mongo.js');
const Clase = require('./_lib/Clase.js');
const { prepararCors, exigirSesion, exigirAdmin, validarClase } = require('./_lib/auth.js');

// Tope de la demo: cuantas clases puede crear el admin de prueba, sin contar
// las de ejemplo. La restauracion de cada noche las borra.
const MAX_CLASES_CREADAS = 10;

module.exports = async (req, res) => {
  if (prepararCors(req, res)) return;

  try {
    // Leer las clases lo puede hacer cualquier alumno; crearlas, solo el admin
    if (req.method === 'GET') {
      if (!await exigirSesion(req, res)) return;
      await conectarMongo();
      return await listar(res);
    }

    if (req.method === 'POST') {
      if (!await exigirAdmin(req, res)) return;
      await conectarMongo();
      return await crear(req, res);
    }

    res.status(405).send({ codigo: 14, mensaje: 'metodo no permitido' });
  } catch (error) {
    // El 11000 de Mongo es "esto ya existe". Aqui solo puede ser que se repita
    // la pareja numero+parte, asi que se avisa en vez de dar un error raro.
    if (error.code === 11000) {
      return res.status(409).send({ codigo: 2, mensaje: 'esa parte de la clase ya existe' });
    }

    console.log(`Error en las clases: ${error.message}`);
    res.status(500).send({ codigo: 9, mensaje: 'error al acceder a las clases' });
  }
};

// Por clase y, dentro, por parte: la web las pinta en ese mismo orden
async function listar(res) {
  const clases = await Clase.find({}).sort({ numero: 1, parte: 1 });
  res.status(200).send({ codigo: 0, mensaje: 'listado de clases', clases });
}

async function crear(req, res) {
  const datos = validarClase(req.body ?? {});
  if (datos.error) {
    return res.status(400).send({ codigo: 1, mensaje: datos.error });
  }

  const creadas = await Clase.countDocuments({ demo: { $ne: true } });
  if (creadas >= MAX_CLASES_CREADAS) {
    return res.status(429).send({
      codigo: 15,
      mensaje: `en la demo se pueden crear como mucho ${MAX_CLASES_CREADAS} clases: borra alguna antes`,
    });
  }

  // Varias partes por clase si, pero la misma parte dos veces no
  const yaExiste = await Clase.findOne({ numero: datos.numero, parte: datos.parte });
  if (yaExiste) {
    return res.status(409).send({
      codigo: 2,
      mensaje: `ya existe la parte ${datos.parte} de la clase ${datos.numero}`,
    });
  }

  const clase = await Clase.create(datos);
  res.status(201).send({ codigo: 0, mensaje: `clase ${clase.numero} creada`, clase });
}
