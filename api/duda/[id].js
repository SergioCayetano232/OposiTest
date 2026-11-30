// PATCH  /api/duda/:id -> cambia una duda (solo admin)
// DELETE /api/duda/:id -> la borra (solo admin)
//
// Las dudas de ejemplo de la demo no se tocan: si se borrasen, la demo se
// quedaria sin dudas hasta la restauracion de la noche.
const conectarMongo = require('../_lib/mongo.js');
const Duda = require('../_lib/Duda.js');
const { prepararCors, exigirAdmin, validarDuda } = require('../_lib/auth.js');

module.exports = async (req, res) => {
  if (prepararCors(req, res)) return;

  if (!await exigirAdmin(req, res)) return;

  // El id llega en la ruta: /api/duda/loquesea
  const { id } = req.query;

  try {
    await conectarMongo();

    if (req.method === 'PATCH') return await editar(req, res, id);
    if (req.method === 'DELETE') return await borrar(res, id);

    res.status(405).send({ codigo: 14, mensaje: 'metodo no permitido' });
  } catch (error) {
    console.log(`Error al modificar la duda: ${error.message}`);
    res.status(500).send({ codigo: 9, mensaje: 'error al modificar la duda' });
  }
};

async function editar(req, res, id) {
  const datos = validarDuda(req.body ?? {});
  if (datos.error) {
    return res.status(400).send({ codigo: 1, mensaje: datos.error });
  }

  const duda = await Duda.findById(id);
  if (!duda) {
    return res.status(404).send({ codigo: 12, mensaje: 'esa duda no existe' });
  }

  if (duda.demo) return rechazarEjemplo(res);

  Object.assign(duda, datos);
  await duda.save();

  res.status(200).send({ codigo: 0, mensaje: 'duda guardada', duda });
}

async function borrar(res, id) {
  // El filtro deja fuera las de ejemplo en la misma operacion que borra
  const duda = await Duda.findOneAndDelete({ _id: id, demo: { $ne: true } });
  if (!duda) {
    if (await Duda.exists({ _id: id })) return rechazarEjemplo(res);
    return res.status(404).send({ codigo: 12, mensaje: 'esa duda no existe' });
  }

  res.status(200).send({ codigo: 0, mensaje: 'duda borrada' });
}

function rechazarEjemplo(res) {
  return res.status(403).send({
    codigo: 16,
    mensaje: 'en la demo no se pueden cambiar ni borrar las dudas de ejemplo',
  });
}
