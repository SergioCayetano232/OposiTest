// GET  /api/apuntes -> lista los apuntes, sin el PDF (cualquiera con sesion)
// POST /api/apuntes -> en la demo no se suben archivos: siempre lo rechaza
const conectarMongo = require('./_lib/mongo.js');
const Apunte = require('./_lib/Apunte.js');
const { prepararCors, exigirSesion, exigirAdmin } = require('./_lib/auth.js');

module.exports = async (req, res) => {
  if (prepararCors(req, res)) return;

  try {
    if (req.method === 'GET') {
      if (!await exigirSesion(req, res)) return;
      await conectarMongo();
      return await listar(res);
    }

    // Cualquiera puede entrar como admin en la demo, asi que la subida se
    // cierra aqui y no solo escondiendo el boton
    if (req.method === 'POST') {
      if (!await exigirAdmin(req, res)) return;
      return res.status(403).send({ codigo: 16, mensaje: 'en la demo no se pueden subir archivos' });
    }

    res.status(405).send({ codigo: 14, mensaje: 'metodo no permitido' });
  } catch (error) {
    console.log(`Error en los apuntes: ${error.message}`);
    res.status(500).send({ codigo: 9, mensaje: 'error al acceder a los apuntes' });
  }
};

// Los mas nuevos primero. El PDF no viaja aqui (es "select: false" en el
// modelo): la lista seria de megas y solo hace falta al descargar.
async function listar(res) {
  const apuntes = await Apunte.find({}).sort({ fechaCreacion: -1 });
  res.status(200).send({ codigo: 0, mensaje: 'listado de apuntes', apuntes });
}
