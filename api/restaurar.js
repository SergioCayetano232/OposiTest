// GET /api/restaurar -> deja la demo en su estado inicial. La llama el cron de
// Vercel cada noche (ver "crons" en vercel.json).
//
// Vercel manda "Authorization: Bearer <CRON_SECRET>" en cada llamada del cron.
// Sin esa cabecera exacta no se toca nada: si no, cualquiera podria vaciar la
// demo llamando a esta direccion.
const crypto = require('node:crypto');
const { restaurarTodo } = require('./_lib/restaurar.js');

// Compara en tiempo constante, para no dar pistas del secreto por lo que tarda.
// timingSafeEqual exige la misma longitud: si no la tienen, ya no coinciden.
const cabeceraValida = (cabecera, secreto) => {
  if (!secreto || typeof cabecera !== 'string') return false;

  const recibida = Buffer.from(cabecera);
  const esperada = Buffer.from(`Bearer ${secreto}`);
  if (recibida.length !== esperada.length) return false;

  return crypto.timingSafeEqual(recibida, esperada);
};

module.exports = async (req, res) => {
  if (req.method !== 'GET') {
    return res.status(405).send({ codigo: 14, mensaje: 'metodo no permitido' });
  }

  if (!cabeceraValida(req.headers['authorization'], process.env.CRON_SECRET)) {
    return res.status(401).send({ codigo: 10, mensaje: 'no autorizado' });
  }

  const inicio = Date.now();

  try {
    const resumen = await restaurarTodo();
    console.log(`Demo restaurada en ${Date.now() - inicio} ms`);

    // Solo cuantas cosas se han dejado, nada de datos
    res.status(200).send({
      codigo: 0,
      mensaje: 'demo restaurada',
      ms: Date.now() - inicio,
      cuentas: resumen.cuentas,
      apuntes: resumen.apuntes,
      clases: resumen.clases,
      dudas: resumen.dudas,
      flashcards: resumen.flashcards,
      intentos: resumen.intentos,
    });
  } catch (error) {
    // El motivo va al registro de Vercel, que solo ve el dueño del proyecto
    console.log(`Error al restaurar la demo: ${error.message}`);
    res.status(500).send({ codigo: 9, mensaje: 'no se ha podido restaurar la demo' });
  }
};

module.exports.cabeceraValida = cabeceraValida;
