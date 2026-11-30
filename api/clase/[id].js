// PATCH  /api/clase/:id -> cambia los datos de una clase (solo admin)
// DELETE /api/clase/:id -> borra la clase (solo admin)
//
// Las clases de ejemplo de la demo no se tocan: si se borrasen, la demo se
// quedaria sin clases hasta la restauracion de la noche.
const conectarMongo = require('../_lib/mongo.js');
const Clase = require('../_lib/Clase.js');
const { prepararCors, exigirAdmin, validarClase } = require('../_lib/auth.js');

module.exports = async (req, res) => {
  if (prepararCors(req, res)) return;

  if (!await exigirAdmin(req, res)) return;

  // El id llega en la ruta: /api/clase/loquesea
  const { id } = req.query;

  try {
    await conectarMongo();

    if (req.method === 'PATCH') return await editar(req, res, id);
    if (req.method === 'DELETE') return await borrar(res, id);

    res.status(405).send({ codigo: 14, mensaje: 'metodo no permitido' });
  } catch (error) {
    // Igual que al crear: si choca con otra parte, se avisa con su mensaje
    if (error.code === 11000) {
      return res.status(409).send({ codigo: 2, mensaje: 'esa parte de la clase ya existe' });
    }

    console.log(`Error al modificar la clase: ${error.message}`);
    res.status(500).send({ codigo: 9, mensaje: 'error al modificar la clase' });
  }
};

async function editar(req, res, id) {
  const datos = validarClase(req.body ?? {});
  if (datos.error) {
    return res.status(400).send({ codigo: 1, mensaje: datos.error });
  }

  const clase = await Clase.findById(id);
  if (!clase) {
    return res.status(404).send({ codigo: 12, mensaje: 'esa clase no existe' });
  }

  if (clase.demo) return rechazarEjemplo(res);

  // Si lo mueve de sitio, que ahi no haya ya otro video
  if (datos.numero !== clase.numero || datos.parte !== clase.parte) {
    const ocupado = await Clase.findOne({ numero: datos.numero, parte: datos.parte });
    if (ocupado) {
      return res.status(409).send({
        codigo: 2,
        mensaje: `ya existe la parte ${datos.parte} de la clase ${datos.numero}`,
      });
    }
  }

  Object.assign(clase, datos);
  await clase.save();

  res.status(200).send({ codigo: 0, mensaje: `clase ${clase.numero} guardada`, clase });
}

async function borrar(res, id) {
  // El filtro deja fuera las de ejemplo en la misma operacion que borra
  const clase = await Clase.findOneAndDelete({ _id: id, demo: { $ne: true } });
  if (!clase) {
    if (await Clase.exists({ _id: id })) return rechazarEjemplo(res);
    return res.status(404).send({ codigo: 12, mensaje: 'esa clase no existe' });
  }

  res.status(200).send({ codigo: 0, mensaje: `clase ${clase.numero} borrada` });
}

function rechazarEjemplo(res) {
  return res.status(403).send({
    codigo: 16,
    mensaje: 'en la demo no se pueden cambiar ni borrar las clases de ejemplo',
  });
}
