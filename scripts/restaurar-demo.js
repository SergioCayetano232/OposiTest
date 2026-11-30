// Deja la base de datos de la demo en su estado inicial, a mano:
//
//   npm run restaurar-demo
//
// Lee URL_MONGODB del .env. Lo que hace de verdad esta en api/_lib/restaurar.js,
// que es lo mismo que usa el cron de cada noche.
const mongoose = require('mongoose');
const { restaurarTodo } = require('../api/_lib/restaurar.js');

const inicio = Date.now();

restaurarTodo()
  .then((r) => {
    console.log(`restaurada la base de datos "${r.baseDeDatos}" en ${Date.now() - inicio} ms`);
    console.log(
      `${r.cuentas} cuentas de prueba, ${r.apuntes} apunte, ${r.clases} vídeos de clase, ` +
        `${r.dudas} dudas, ${r.flashcards} flashcards y ${r.intentos} intentos de partida`
    );
  })
  .catch((error) => {
    console.error(`No se ha restaurado la demo: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
