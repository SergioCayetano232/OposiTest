// Deja la base de datos de la demo en su estado inicial.
//
//   npm run restaurar-demo
//
// Lee URL_MONGODB del .env. Antes de tocar nada comprueba que la base de datos
// lleva "demo" en el nombre: asi es imposible borrar otra por equivocacion.
//
// Las contraseñas de las cuentas de prueba son al azar y no se guardan en
// ningun sitio: a estas cuentas se entra con los botones de la pantalla de
// acceso, nunca escribiendo la contraseña.
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

const conectarMongo = require('../api/_lib/mongo.js');
const Usuario = require('../api/_lib/Usuario.js');
const Apunte = require('../api/_lib/Apunte.js');
const Clase = require('../api/_lib/Clase.js');
const Duda = require('../api/_lib/Duda.js');

// Nombres y DNI a proposito inventados: son lo que sale en la marca de agua
const CUENTAS = [
  { email: 'alumno.demo@example.com', nombre: 'Alumno de Prueba', dni: '***12345Z', rol: 'alumno' },
  { email: 'admin.demo@example.com', nombre: 'Admin de Prueba', dni: '***54321Z', rol: 'admin' },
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

// ---------- APUNTE DE EJEMPLO ----------

// El texto del apunte: cada pagina es una lista de bloques
const PAGINAS = [
  [
    { titulo: '1. Qué es un porcentaje' },
    {
      texto:
        'Un porcentaje es una fracción con denominador 100: el 15 % de una cantidad son 15 de cada 100 partes. Para calcularlo se multiplica la cantidad por el porcentaje y se divide entre 100. Ejemplo: el 15 % de 240 es 240 × 15 ÷ 100 = 36.',
    },
    { titulo: '2. Subidas y bajadas' },
    {
      texto:
        'Para subir un precio un 21 % se multiplica por 1,21; para rebajarlo un 25 %, por 0,75. Dos cambios seguidos se multiplican: subir un 10 % y bajar luego un 10 % deja el precio en 1,10 × 0,90 = 0,99, es decir, un 1 % por debajo del inicial.',
    },
    { titulo: '3. Quitar un porcentaje ya aplicado' },
    {
      texto:
        'Si un precio con un 21 % de IVA es de 121 €, el precio sin IVA no se calcula restando el 21 % de 121, sino dividiendo: 121 ÷ 1,21 = 100 €.',
    },
  ],
  [
    { titulo: '4. Regla de tres directa' },
    {
      texto:
        'Cuando una cantidad crece, la otra también. Si 3 bolígrafos cuestan 2,40 €, 8 bolígrafos cuestan 8 × 2,40 ÷ 3 = 6,40 €.',
    },
    { titulo: '5. Regla de tres inversa' },
    {
      texto:
        'Cuando una cantidad crece, la otra baja. Si 4 personas tardan 6 horas en hacer un trabajo, 8 personas al mismo ritmo tardan 4 × 6 ÷ 8 = 3 horas.',
    },
    { titulo: '6. Trucos para el examen' },
    { texto: '• Antes de calcular, decide si la relación es directa o inversa.' },
    { texto: '• Comprueba que el resultado tiene sentido: más personas no pueden tardar más.' },
    { texto: '• Los porcentajes sobre porcentajes se multiplican, no se suman.' },
  ],
];

// Parte un texto en lineas que quepan en el ancho dado
function partirEnLineas(texto, fuente, tamano, ancho) {
  const lineas = [];
  let actual = '';
  for (const palabra of texto.split(' ')) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (fuente.widthOfTextAtSize(prueba, tamano) > ancho && actual) {
      lineas.push(actual);
      actual = palabra;
    } else {
      actual = prueba;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
}

async function crearPdfEjemplo() {
  const pdf = await PDFDocument.create();
  pdf.setTitle('Porcentajes y reglas de tres');
  pdf.setAuthor('OposiTest (demo)');

  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrita = await pdf.embedFont(StandardFonts.HelveticaBold);
  const tinta = rgb(0x0b / 255, 0x6e / 255, 0x63 / 255);
  const gris = rgb(0.35, 0.4, 0.38);
  const margen = 64;

  PAGINAS.forEach((bloques, i) => {
    const pagina = pdf.addPage([595, 842]); // A4
    const ancho = pagina.getWidth() - margen * 2;
    let y = pagina.getHeight() - margen;

    if (i === 0) {
      pagina.drawText('Porcentajes y reglas de tres', { x: margen, y, size: 24, font: negrita, color: tinta });
      y -= 22;
      pagina.drawText('Apunte de ejemplo · Matemáticas', { x: margen, y, size: 11, font: normal, color: gris });
      y -= 40;
    }

    for (const bloque of bloques) {
      if (bloque.titulo) {
        y -= 8;
        pagina.drawText(bloque.titulo, { x: margen, y, size: 14, font: negrita, color: tinta });
        y -= 22;
      } else {
        for (const linea of partirEnLineas(bloque.texto, normal, 11.5, ancho)) {
          pagina.drawText(linea, { x: margen, y, size: 11.5, font: normal });
          y -= 17;
        }
        y -= 8;
      }
    }

    pagina.drawText(`Apunte inventado para la demo de OposiTest · Página ${i + 1} de ${PAGINAS.length}`, {
      x: margen,
      y: 40,
      size: 9,
      font: normal,
      color: gris,
    });
  });

  return Buffer.from(await pdf.save()).toString('base64');
}

async function restaurarApuntes() {
  const contenido = await crearPdfEjemplo();

  await Apunte.deleteMany({});
  await Apunte.create({
    tema: 'mates',
    titulo: 'Porcentajes y reglas de tres',
    descripcion: 'Apunte de ejemplo de dos páginas, con teoría y ejemplos resueltos.',
    contenido,
    bytes: Math.floor((contenido.length * 3) / 4),
  });

  console.log('apunte de ejemplo listo');
}

// ---------- CLASES DE EJEMPLO ----------

// Videos publicos de canales educativos, revisados uno a uno. La primera clase
// va en dos partes para que se vea como se agrupan.
const CLASES = [
  {
    numero: 1,
    parte: 1,
    titulo: 'Porcentajes: cómo se calculan',
    url: 'https://www.youtube.com/watch?v=bH-CiO1VNI8',
    descripcion: 'Un ejemplo resuelto paso a paso. Vídeo de Khan Academy en Español.',
  },
  {
    numero: 1,
    parte: 2,
    titulo: 'Problemas de porcentajes',
    url: 'https://www.youtube.com/watch?v=_HxLDNtzY0Y',
    descripcion: 'Porcentajes aplicados a problemas. Vídeo de Khan Academy en Español.',
  },
  {
    numero: 2,
    parte: 1,
    titulo: 'Más práctica con porcentajes',
    url: 'https://www.youtube.com/watch?v=MkhQchNIHLs',
    descripcion: 'Otra tanda de problemas de porcentajes resueltos. Vídeo de Khan Academy en Español.',
  },
];

async function restaurarClases() {
  await Clase.deleteMany({});
  await Clase.insertMany(CLASES.map((clase) => ({ ...clase, demo: true })));
  console.log(`clases de ejemplo listas: ${CLASES.length} vídeos`);
}

// ---------- DUDAS DE EJEMPLO ----------

// Linea en blanco = parrafo nuevo; linea que empieza por guion = punto de lista
const DUDAS = [
  {
    tema: 'mates',
    asunto: '¿Por qué no puedo restar el 21 % para quitar el IVA?',
    respuesta:
      'Porque el 21 % se calculó sobre el precio sin IVA, no sobre el precio final. Si algo cuesta 121 € con IVA y le restas el 21 % de 121 (25,41 €), te quedan 95,59 €, que no es el precio de partida.\n\n' +
      'Lo correcto es dividir: 121 ÷ 1,21 = 100 €. Vale para cualquier subida: para deshacerla, se divide entre el mismo número por el que se multiplicó.',
  },
  {
    tema: 'mates',
    asunto: '¿Cómo sé si una regla de tres es directa o inversa?',
    respuesta:
      'Fíjate en qué le pasa a una cantidad cuando la otra crece:\n' +
      '- Si crecen las dos a la vez (más kilos, más precio), es directa.\n' +
      '- Si una crece y la otra baja (más personas, menos horas), es inversa.\n\n' +
      'En la inversa el producto se mantiene: 4 personas × 6 horas = 8 personas × x horas, así que x = 3 horas.',
  },
  {
    tema: 'lengua',
    asunto: '¿Cuándo se escribe porqué, porque, por qué y por que?',
    respuesta:
      '- Por qué, separado y con tilde: en preguntas, directas o indirectas. ¿Por qué no vienes? No sé por qué no vienes.\n' +
      '- Porque, junto y sin tilde: para dar la causa. No voy porque llueve.\n' +
      '- Porqué, junto y con tilde: es un sustantivo y va con artículo. No entiendo el porqué de su enfado.\n' +
      '- Por que, separado y sin tilde: la preposición «por» seguida de «que», por ejemplo detrás de verbos que piden «por». Lucha por que todos tengan las mismas oportunidades.',
  },
  {
    tema: 'lengua',
    asunto: '¿Las mayúsculas llevan tilde?',
    respuesta:
      'Sí. Las mayúsculas llevan tilde igual que las minúsculas: ÁFRICA, Álvaro, ÉXITO. No ponerla es una falta de ortografía, también en un examen escrito a mano.',
  },
  {
    tema: 'general',
    asunto: '¿Qué hago si me atasco en una serie de números?',
    respuesta:
      'Prueba en este orden:\n' +
      '- Mira la diferencia entre cada número y el siguiente: si es siempre la misma, la serie suma o resta.\n' +
      '- Si las diferencias cambian, mira si cada número es el doble, el triple o la mitad del anterior.\n' +
      '- Si tampoco, comprueba si cada número es la suma de los dos anteriores o si hay dos series intercaladas.\n\n' +
      'Y si fallar resta, no te empeñes: déjala en blanco y vuelve a ella al final.',
  },
];

async function restaurarDudas() {
  await Duda.deleteMany({});
  await Duda.insertMany(DUDAS.map((duda) => ({ ...duda, demo: true })));
  console.log(`dudas de ejemplo listas: ${DUDAS.length}`);
}

async function main() {
  const nombre = await comprobarBaseDeDatos();
  console.log(`restaurando la base de datos "${nombre}"`);
  await restaurarCuentas();
  await restaurarApuntes();
  await restaurarClases();
  await restaurarDudas();
}

main()
  .catch((error) => {
    console.error(`No se ha restaurado la demo: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
