// GET    /api/flashcards                       -> lista las tarjetas (con sesion)
// POST   /api/flashcards                       -> crea una tarjeta (con sesion)
// PATCH  /api/flashcards?id=X  { voto }        -> vota: arriba, abajo o ninguno (con sesion)
// PATCH  /api/flashcards?id=X  { repaso }      -> estudio: sabida o no-sabida (con sesion)
// PATCH  /api/flashcards?id=X  { accion: 'verificar' } -> la verifica (solo admin)
// DELETE /api/flashcards?id=X                  -> la borra (solo admin)
//
// Todo va en una sola funcion a proposito: el plan gratuito de Vercel admite 12
// y ya se usan 11. El id del alumno sale siempre del token, nunca del cuerpo de
// la peticion, y como cada voto es un id dentro de una lista, nadie vota dos veces.
const mongoose = require('mongoose');
const conectarMongo = require('./_lib/mongo.js');
const Flashcard = require('./_lib/Flashcard.js');
const RepasoFlashcard = require('./_lib/RepasoFlashcard.js');
const { prepararCors, exigirSesion, TEMAS_DUDA } = require('./_lib/auth.js');

const MAX_FRENTE = 300;
const MAX_DORSO = 800;
// Para que un alumno no pueda llenar la lista de revision del profesor
const MAX_PENDIENTES_POR_ALUMNO = 30;
// Tope de la demo: tarjetas creadas entre todos, sin contar las de ejemplo.
// La cuenta de alumno la comparten todos los visitantes, asi que un tope por
// alumno no bastaria. La restauracion de cada noche las borra.
const MAX_TARJETAS_CREADAS = 20;

// Dias que tarda en volver una tarjeta segun los aciertos seguidos
const ESPERAS = [3, 7, 14, 30];

const esAdmin = (usuario) => usuario.rol === 'admin';

// El dia de hoy en España, como '2026-11-08'
const hoyEnEspana = () => {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const valor = (tipo) => partes.find((p) => p.type === tipo).value;
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
};

const enUtc = (dia) => Date.parse(`${dia}T00:00:00Z`);
const sumarDias = (dia, dias) => new Date(enUtc(dia) + dias * 86400000).toISOString().slice(0, 10);
const diasEntre = (desde, hasta) => Math.round((enUtc(hasta) - enUtc(desde)) / 86400000);

// Lo que recibe la web: los totales y su propio voto, sin ids de nadie
const paraEnviar = (tarjeta, usuario, repaso = null, hoy = hoyEnEspana()) => {
  // El voto del autor no cuenta, por si alguno se emitio antes de prohibirlo
  const sinAutor = (votos) => votos.filter((id) => id !== tarjeta.autor);
  const arriba = sinAutor(tarjeta.votosArriba);
  const abajo = sinAutor(tarjeta.votosAbajo);

  return {
    _id: tarjeta._id,
    tema: tarjeta.tema,
    frente: tarjeta.frente,
    dorso: tarjeta.dorso,
    estado: tarjeta.estado,
    fechaCreacion: tarjeta.fechaCreacion,
    arriba: arriba.length,
    abajo: abajo.length,
    esMia: tarjeta.autor === usuario.idUsuario,
    // Solo el calendario de quien pregunta; dias <= 0 significa que ya le toca
    repaso: repaso ? { nivel: repaso.nivel, dias: diasEntre(hoy, repaso.proximo) } : null,
    miVoto: arriba.includes(usuario.idUsuario)
      ? 'arriba'
      : abajo.includes(usuario.idUsuario)
        ? 'abajo'
        : 'ninguno',
  };
};

const noExiste = (res) => res.status(404).send({ codigo: 12, mensaje: 'esa flashcard no existe' });

module.exports = async (req, res) => {
  if (prepararCors(req, res)) return;

  const usuario = await exigirSesion(req, res);
  if (!usuario) return;

  try {
    await conectarMongo();

    if (req.method === 'GET') return await listar(res, usuario);
    if (req.method === 'POST') return await crear(req, res, usuario);

    if (req.method === 'PATCH' || req.method === 'DELETE') {
      const { id } = req.query;
      if (!mongoose.isValidObjectId(id)) return noExiste(res);
      if (req.method === 'DELETE') return await borrar(res, usuario, id);
      return await modificar(req, res, usuario, id);
    }

    res.status(405).send({ codigo: 14, mensaje: 'metodo no permitido' });
  } catch (error) {
    console.log(`Error en las flashcards: ${error.message}`);
    res.status(500).send({ codigo: 9, mensaje: 'error al acceder a las flashcards' });
  }
};

// Las mas nuevas primero
async function listar(res, usuario) {
  const [tarjetas, repasos] = await Promise.all([
    Flashcard.find({}).sort({ fechaCreacion: -1 }).lean(),
    RepasoFlashcard.find({ usuario: usuario.idUsuario }).lean(),
  ]);
  const porTarjeta = new Map(repasos.map((r) => [r.tarjeta.toString(), r]));
  const hoy = hoyEnEspana();

  res.status(200).send({
    codigo: 0,
    mensaje: 'listado de flashcards',
    flashcards: tarjetas.map((t) => paraEnviar(t, usuario, porTarjeta.get(t._id.toString()), hoy)),
  });
}

async function crear(req, res, usuario) {
  const cuerpo = req.body ?? {};
  const tema = typeof cuerpo.tema === 'string' ? cuerpo.tema.trim() : '';
  const frente = typeof cuerpo.frente === 'string' ? cuerpo.frente.trim() : '';
  const dorso = typeof cuerpo.dorso === 'string' ? cuerpo.dorso.trim() : '';

  if (!TEMAS_DUDA.includes(tema)) {
    return res.status(400).send({ codigo: 1, mensaje: 'elige la categoria del temario' });
  }
  if (!frente || !dorso) {
    return res.status(400).send({ codigo: 1, mensaje: 'rellena las dos caras de la tarjeta' });
  }
  if (frente.length > MAX_FRENTE) {
    return res.status(400).send({ codigo: 1, mensaje: `el concepto no puede pasar de ${MAX_FRENTE} caracteres` });
  }
  if (dorso.length > MAX_DORSO) {
    return res.status(400).send({ codigo: 1, mensaje: `la explicacion no puede pasar de ${MAX_DORSO} caracteres` });
  }

  const creadas = await Flashcard.countDocuments({ demo: { $ne: true } });
  if (creadas >= MAX_TARJETAS_CREADAS) {
    return res.status(429).send({
      codigo: 15,
      mensaje: `en la demo se pueden crear como mucho ${MAX_TARJETAS_CREADAS} flashcards entre todos`,
    });
  }

  if (!esAdmin(usuario)) {
    const pendientes = await Flashcard.countDocuments({
      autor: usuario.idUsuario,
      estado: 'pendiente',
    });
    if (pendientes >= MAX_PENDIENTES_POR_ALUMNO) {
      return res.status(429).send({
        codigo: 15,
        mensaje: `tienes ${MAX_PENDIENTES_POR_ALUMNO} tarjetas sin revisar: espera a que el profesor las verifique`,
      });
    }
  }

  // Las que escribe el profesor ya salen verificadas
  const tarjeta = await Flashcard.create({
    tema,
    frente,
    dorso,
    autor: usuario.idUsuario,
    estado: esAdmin(usuario) ? 'verificada' : 'pendiente',
  });

  res.status(201).send({
    codigo: 0,
    mensaje: 'flashcard publicada',
    flashcard: paraEnviar(tarjeta, usuario),
  });
}

async function modificar(req, res, usuario, id) {
  const { accion, voto, repaso } = req.body ?? {};
  if (repaso !== undefined) return await repasar(res, usuario, id, repaso);

  let cambio;

  if (accion === 'verificar') {
    if (!esAdmin(usuario)) {
      return res.status(403).send({ codigo: 11, mensaje: 'no tienes permiso para esto' });
    }
    cambio = { estado: 'verificada' };
  } else if (voto === 'arriba') {
    cambio = { $addToSet: { votosArriba: usuario.idUsuario }, $pull: { votosAbajo: usuario.idUsuario } };
  } else if (voto === 'abajo') {
    cambio = { $addToSet: { votosAbajo: usuario.idUsuario }, $pull: { votosArriba: usuario.idUsuario } };
  } else if (voto === 'ninguno') {
    cambio = { $pull: { votosArriba: usuario.idUsuario, votosAbajo: usuario.idUsuario } };
  } else {
    return res.status(400).send({ codigo: 1, mensaje: 'accion no valida' });
  }

  // El filtro impide votar la propia tarjeta en la misma operacion que guarda el voto
  const esVoto = accion !== 'verificar';
  const filtro = esVoto ? { _id: id, autor: { $ne: usuario.idUsuario } } : { _id: id };
  const tarjeta = await Flashcard.findOneAndUpdate(filtro, cambio, { returnDocument: 'after' });

  if (!tarjeta) {
    if (esVoto && (await Flashcard.exists({ _id: id }))) {
      return res.status(403).send({ codigo: 11, mensaje: 'no puedes votar tu propia flashcard' });
    }
    return noExiste(res);
  }

  const miRepaso = await RepasoFlashcard.findOne({ usuario: usuario.idUsuario, tarjeta: id }).lean();

  res.status(200).send({
    codigo: 0,
    mensaje: 'flashcard actualizada',
    flashcard: paraEnviar(tarjeta, usuario, miRepaso),
  });
}

// Guarda lo que ha dicho el alumno y programa el siguiente repaso.
async function repasar(res, usuario, id, respuesta) {
  if (respuesta !== 'sabida' && respuesta !== 'no-sabida') {
    return res.status(400).send({ codigo: 1, mensaje: 'respuesta no valida' });
  }

  const tarjeta = await Flashcard.findById(id).lean();
  if (!tarjeta) return noExiste(res);

  // Solo se estudia lo que ya ha revisado el profesor
  if (tarjeta.estado !== 'verificada') {
    return res.status(400).send({ codigo: 1, mensaje: 'esa flashcard aun no esta verificada' });
  }

  const clave = { usuario: usuario.idUsuario, tarjeta: id };
  const actual = await RepasoFlashcard.findOne(clave).lean();
  const hoy = hoyEnEspana();
  let nuevo;

  if (respuesta === 'no-sabida') {
    nuevo = { nivel: 0, proximo: sumarDias(hoy, 1) };
  } else if (actual && actual.proximo > hoy) {
    // Aun no le tocaba (repaso libre, o la acaba de fallar hoy): acertar no
    // adelanta el calendario, asi lo fallado sigue volviendo mañana.
    return res.status(200).send({
      codigo: 0,
      mensaje: 'repaso sin cambios',
      flashcard: paraEnviar(tarjeta, usuario, actual, hoy),
    });
  } else {
    const nivel = actual?.nivel ?? 0;
    nuevo = { nivel: nivel + 1, proximo: sumarDias(hoy, ESPERAS[Math.min(nivel, ESPERAS.length - 1)]) };
  }

  const guardado = await RepasoFlashcard.findOneAndUpdate(clave, { $set: nuevo }, {
    upsert: true,
    returnDocument: 'after',
  }).lean();

  res.status(200).send({
    codigo: 0,
    mensaje: 'repaso programado',
    flashcard: paraEnviar(tarjeta, usuario, guardado, hoy),
  });
}

async function borrar(res, usuario, id) {
  if (!esAdmin(usuario)) {
    return res.status(403).send({ codigo: 11, mensaje: 'no tienes permiso para esto' });
  }

  // Las de ejemplo no se borran: si no, la demo se quedaria sin tarjetas hasta
  // la restauracion de la noche. El filtro las deja fuera al borrar.
  const tarjeta = await Flashcard.findOneAndDelete({ _id: id, demo: { $ne: true } });
  if (!tarjeta) {
    if (await Flashcard.exists({ _id: id })) {
      return res.status(403).send({
        codigo: 16,
        mensaje: 'en la demo no se pueden borrar las flashcards de ejemplo',
      });
    }
    return noExiste(res);
  }

  await RepasoFlashcard.deleteMany({ tarjeta: id });
  res.status(200).send({ codigo: 0, mensaje: 'flashcard borrada' });
}
