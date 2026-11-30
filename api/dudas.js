// GET  /api/dudas -> lista las dudas comunes (cualquiera con sesion)
// POST /api/dudas -> crea una duda nueva (solo admin)
const conectarMongo = require('./_lib/mongo.js');
const Duda = require('./_lib/Duda.js');
const { prepararCors, exigirSesion, exigirAdmin, validarDuda } = require('./_lib/auth.js');

// Tope de la demo: cuantas dudas puede crear el admin de prueba, sin contar
// las de ejemplo. La restauracion de cada noche las borra.
const MAX_DUDAS_CREADAS = 10;

module.exports = async (req, res) => {
  if (prepararCors(req, res)) return;

  try {
    // Leerlas lo puede hacer cualquier alumno; escribirlas, solo el admin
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
    console.log(`Error en las dudas: ${error.message}`);
    res.status(500).send({ codigo: 9, mensaje: 'error al acceder a las dudas' });
  }
};

// Las mas nuevas primero: la web ya las agrupa por tema
async function listar(res) {
  const dudas = await Duda.find({}).sort({ fechaCreacion: -1 });
  res.status(200).send({ codigo: 0, mensaje: 'listado de dudas', dudas });
}

async function crear(req, res) {
  const datos = validarDuda(req.body ?? {});
  if (datos.error) {
    return res.status(400).send({ codigo: 1, mensaje: datos.error });
  }

  const creadas = await Duda.countDocuments({ demo: { $ne: true } });
  if (creadas >= MAX_DUDAS_CREADAS) {
    return res.status(429).send({
      codigo: 15,
      mensaje: `en la demo se pueden crear como mucho ${MAX_DUDAS_CREADAS} dudas: borra alguna antes`,
    });
  }

  const duda = await Duda.create(datos);
  res.status(201).send({ codigo: 0, mensaje: 'duda publicada', duda });
}
