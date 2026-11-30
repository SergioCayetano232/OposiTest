// Deja la base de datos de la demo en su estado inicial.
//
//   npm run restaurar-demo
//
// Lee URL_MONGODB del .env. Antes de tocar nada comprueba que la base de datos
// lleva "demo" en el nombre: asi es imposible borrar otra por equivocacion.
//
// De momento solo prepara las dos cuentas de prueba. Las contraseñas son al
// azar y no se guardan en ningun sitio: a estas cuentas se entra con los
// botones de la pantalla de acceso, nunca escribiendo la contraseña.
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const conectarMongo = require('../api/_lib/mongo.js');
const Usuario = require('../api/_lib/Usuario.js');

const CUENTAS = [
  { email: 'alumno.demo@example.com', nombre: 'Alumno de prueba', dni: '***00000T', rol: 'alumno' },
  { email: 'admin.demo@example.com', nombre: 'Admin de prueba', dni: '', rol: 'admin' },
];

async function comprobarBaseDeDatos() {
  const conexion = await conectarMongo();
  const nombre = conexion.name ?? '';

  if (!nombre.toLowerCase().includes('demo')) {
    throw new Error(
      `la base de datos se llama "${nombre}" y no lleva "demo" en el nombre: no se toca nada`
    );
  }

  return nombre;
}

async function restaurarCuentas() {
  for (const cuenta of CUENTAS) {
    const password = bcrypt.hashSync(crypto.randomBytes(32).toString('base64url'), 10);

    await Usuario.findOneAndUpdate(
      { email: cuenta.email },
      { ...cuenta, password, demo: true, verificado: true },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }

  console.log(`cuentas de prueba listas: ${CUENTAS.map((c) => c.rol).join(' y ')}`);
}

async function main() {
  const nombre = await comprobarBaseDeDatos();
  console.log(`restaurando la base de datos "${nombre}"`);
  await restaurarCuentas();
}

main()
  .catch((error) => {
    console.error(`No se ha restaurado la demo: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
