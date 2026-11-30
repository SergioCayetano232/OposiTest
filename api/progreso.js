// GET   /api/progreso -> devuelve el progreso del alumno que llama
// POST  /api/progreso -> guarda un intento nuevo y las preguntas vistas
//
// Cada alumno solo ve y toca lo suyo: el id sale del token, nunca del cuerpo
// de la peticion, asi nadie puede pedir el progreso de otro.
const conectarMongo = require('./_lib/mongo.js');
const Progreso = require('./_lib/Progreso.js');
const { prepararCors, exigirSesion } = require('./_lib/auth.js');

// Tope de intentos guardados por alumno. Con 10 alumnos no se va a llegar,
// pero evita que un documento crezca sin limite si alguien se pone a repetir.
const MAX_INTENTOS = 500;

module.exports = async (req, res) => {
  if (prepararCors(req, res)) return;

  const usuario = await exigirSesion(req, res);
  if (!usuario) return;

  try {
    await conectarMongo();

    if (req.method === 'GET') return await leer(res, usuario);
    if (req.method === 'POST') return await guardar(req, res, usuario);

    res.status(405).send({ codigo: 14, mensaje: 'metodo no permitido' });
  } catch (error) {
    console.log(`Error en el progreso: ${error.message}`);
    res.status(500).send({ codigo: 9, mensaje: 'error al acceder al progreso' });
  }
};

// Convierte el Map de mongoose a un objeto normal para mandarlo como JSON
const vistasComoObjeto = (vistas) => (vistas ? Object.fromEntries(vistas) : {});

async function leer(res, usuario) {
  const progreso = await Progreso.findOne({ usuario: usuario.idUsuario });

  // Alumno nuevo: todavia no tiene documento, devolvemos vacio
  res.status(200).send({
    codigo: 0,
    mensaje: 'progreso del alumno',
    intentos: progreso?.intentos ?? [],
    vistas: vistasComoObjeto(progreso?.vistas),
  });
}

async function guardar(req, res, usuario) {
  const { intento, vistas } = req.body ?? {};

  const progreso =
    (await Progreso.findOne({ usuario: usuario.idUsuario })) ??
    new Progreso({ usuario: usuario.idUsuario, email: usuario.email });

  // El intento es opcional: a veces solo se sincronizan las vistas
  if (intento) {
    progreso.intentos.push({
      tema: intento.tema,
      fecha: intento.fecha,
      aciertos: intento.aciertos,
      fallos: intento.fallos,
      enBlanco: intento.enBlanco,
      nota: intento.nota,
    });

    // Si se pasa del tope, tiramos los mas antiguos
    if (progreso.intentos.length > MAX_INTENTOS) {
      progreso.intentos = progreso.intentos.slice(-MAX_INTENTOS);
    }
  }

  // Las vistas llegan enteras por bloque y sustituyen a las de ese bloque:
  // asi el reinicio de un bloque (que lo deja vacio) tambien se guarda.
  if (vistas && typeof vistas === 'object') {
    for (const [clave, ids] of Object.entries(vistas)) {
      if (Array.isArray(ids)) progreso.vistas.set(clave, ids);
    }
  }

  progreso.actualizado = new Date();
  await progreso.save();

  res.status(200).send({
    codigo: 0,
    mensaje: 'progreso guardado',
    intentos: progreso.intentos,
    vistas: vistasComoObjeto(progreso.vistas),
  });
}
