// GET    /api/apunte/:id -> descarga el PDF con la marca del alumno que llama
// DELETE /api/apunte/:id -> en la demo no se borran: siempre lo rechaza
//
// Quien pide el PDF sale del token, nunca del cuerpo de la peticion: asi nadie
// puede descargarse un apunte marcado con el nombre de otro.
const conectarMongo = require('../_lib/mongo.js');
const Apunte = require('../_lib/Apunte.js');
const Usuario = require('../_lib/Usuario.js');
const { prepararCors, exigirSesion, exigirAdmin } = require('../_lib/auth.js');
const { marcarPdf } = require('../_lib/marcaAgua.js');

module.exports = async (req, res) => {
  if (prepararCors(req, res)) return;

  const { id } = req.query;

  try {
    if (req.method === 'GET') {
      // Descarga cualquier alumno con sesion: se lleva su PDF marcado
      const usuario = await exigirSesion(req, res);
      if (!usuario) return;
      await conectarMongo();
      return await descargar(res, id, usuario);
    }

    // Si alguien borrase el apunte de ejemplo, la demo se quedaria sin
    // apuntes hasta la restauracion de la noche
    if (req.method === 'DELETE') {
      if (!await exigirAdmin(req, res)) return;
      return res.status(403).send({
        codigo: 16,
        mensaje: 'en la demo no se pueden borrar los apuntes de ejemplo',
      });
    }

    res.status(405).send({ codigo: 14, mensaje: 'metodo no permitido' });
  } catch (error) {
    // El PDF venia protegido con contraseña y no se le puede pintar encima.
    // Hay que volver a subirlo sin proteger, que ya lo protege la marca.
    if (error.message?.includes('encrypted')) {
      return res.status(409).send({
        codigo: 3,
        mensaje: 'este PDF esta protegido con contraseña: subelo sin proteger',
      });
    }

    // Se manda el motivo de verdad: si no, con un "no hemos podido" a secas
    // hay que ir a mirar los registros de Vercel para saber que ha pasado.
    console.log(`Error al descargar el apunte: ${error.message}`);
    res.status(500).send({
      codigo: 9,
      mensaje: `no hemos podido preparar el PDF (${error.message})`,
    });
  }
};

// Nombre de fichero sin acentos ni espacios, que viaja en una cabecera
const nombreFichero = (titulo) =>
  titulo
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // fuera los acentos que NFD deja sueltos
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();

async function descargar(res, id, usuario) {
  // Aqui si se pide el PDF, que en el listado no viaja
  const apunte = await Apunte.findById(id).select('+contenido');
  if (!apunte) {
    return res.status(404).send({ codigo: 12, mensaje: 'ese apunte no existe' });
  }

  // Los datos de la marca salen de la ficha del alumno, no del token: asi
  // valen los que el admin haya puesto despues de que el alumno entrara.
  const alumno = await Usuario.findById(usuario.idUsuario).select('nombre dni email');
  if (!alumno) {
    return res.status(401).send({ codigo: 10, mensaje: 'necesitas iniciar sesion' });
  }

  const original = Buffer.from(apunte.contenido, 'base64');
  const marcado = await marcarPdf(original, {
    nombre: alumno.nombre,
    dni: alumno.dni,
    email: alumno.email,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${nombreFichero(apunte.titulo)}.pdf"`
  );
  // Que no se quede en la cache de nadie: cada alumno tiene el suyo
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).send(Buffer.from(marcado));
}
