// Deja la base de datos de la demo en su estado inicial. Lo usan el script
// (npm run restaurar-demo) y la funcion del cron de cada noche (api/restaurar.js),
// asi que solo hay una forma de restaurar.
//
// Antes de tocar nada se comprueba que la base de datos lleva "demo" en el
// nombre: asi es imposible borrar otra por equivocacion.
//
// Las dos cuentas de prueba se aseguran lo primero. Si algo falla despues, la
// demo se queda con datos a medias, pero siempre se puede entrar.
//
// Las contraseñas de las cuentas de prueba son al azar y no se guardan en
// ningun sitio: a estas cuentas se entra con los botones de la pantalla de
// acceso, nunca escribiendo la contraseña.
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

const conectarMongo = require('./mongo.js');
const Usuario = require('./Usuario.js');
const Apunte = require('./Apunte.js');
const Clase = require('./Clase.js');
const Duda = require('./Duda.js');
const Flashcard = require('./Flashcard.js');
const RepasoFlashcard = require('./RepasoFlashcard.js');
const Progreso = require('./Progreso.js');

// Nombres y DNI a proposito inventados: son lo que sale en la marca de agua
const CUENTAS = [
  { email: 'alumno.demo@example.com', nombre: 'Alumno de Prueba', dni: '***12345Z', rol: 'alumno' },
  { email: 'admin.demo@example.com', nombre: 'Admin de Prueba', dni: '***54321Z', rol: 'admin' },
];

// Solo se restaura una base de datos que lleve "demo" en el nombre
const esBaseDeDemo = (nombre) => (nombre ?? '').toLowerCase().includes('demo');

async function comprobarBaseDeDatos() {
  const conexion = await conectarMongo();
  const nombre = conexion.name ?? '';

  if (!esBaseDeDemo(nombre)) {
    throw new Error(
      `la base de datos se llama "${nombre}" y no lleva "demo" en el nombre: no se toca nada`
    );
  }

  return nombre;
}

async function restaurarCuentas() {
  const ids = {};

  for (const cuenta of CUENTAS) {
    const password = bcrypt.hashSync(crypto.randomBytes(32).toString('base64url'), 10);

    const usuario = await Usuario.findOneAndUpdate(
      { email: cuenta.email },
      { ...cuenta, password, demo: true, verificado: true },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true, returnDocument: 'after' }
    );
    ids[cuenta.rol] = usuario._id.toString();
  }

  // Las que haya creado el admin de prueba desde el panel no sobreviven a la noche
  await Usuario.deleteMany({ demo: { $ne: true } });
  return ids;
}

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

}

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
}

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
}

// Los votos de partida van con ids inventados que no son de ninguna cuenta.
// "alumno" y "admin" se cambian por los ids de las cuentas de prueba.
const FLASHCARDS = [
  {
    tema: 'mates',
    frente: '¿Cómo se quita el IVA de un precio?',
    dorso: 'Se divide entre 1,21 (si el IVA es del 21 %). Restar el 21 % al precio final da un resultado más bajo de la cuenta.',
    estado: 'verificada',
    autor: 'admin',
    arriba: ['ejemplo-1', 'ejemplo-2', 'ejemplo-3'],
    abajo: [],
  },
  {
    tema: 'mates',
    frente: 'Si 4 personas tardan 6 horas, ¿cuánto tardan 8 al mismo ritmo?',
    dorso: '3 horas. Es una regla de tres inversa: el producto se mantiene, 4 × 6 = 8 × x, así que x = 24 ÷ 8 = 3.',
    estado: 'verificada',
    autor: 'admin',
    arriba: ['ejemplo-1', 'ejemplo-2'],
    abajo: [],
  },
  {
    tema: 'lengua',
    frente: '¿«Echo de menos» o «hecho de menos»?',
    dorso: '«Echo de menos», sin h: viene del verbo echar. «Hecho» es del verbo hacer.',
    estado: 'verificada',
    autor: 'admin',
    arriba: ['ejemplo-1', 'alumno'],
    abajo: [],
  },
  {
    tema: 'lengua',
    frente: '¿«A ver» o «haber»?',
    dorso: '«A ver» es la preposición a más el verbo ver: vamos a ver. «Haber» es un verbo: tiene que haber más sillas.',
    estado: 'verificada',
    autor: 'alumno',
    arriba: ['ejemplo-2'],
    abajo: ['ejemplo-3'],
  },
  {
    tema: 'general',
    frente: 'Serie: 2, 6, 18, 54… ¿qué número sigue?',
    dorso: '162. Cada número es el triple del anterior.',
    estado: 'verificada',
    autor: 'admin',
    arriba: ['ejemplo-3'],
    abajo: [],
  },
  {
    tema: 'mates',
    frente: 'Subir un precio un 10 % y luego bajarlo un 10 %, ¿lo deja igual?',
    dorso: 'No. 1,10 × 0,90 = 0,99: el precio queda un 1 % por debajo del inicial.',
    estado: 'verificada',
    autor: 'admin',
    arriba: ['ejemplo-1', 'ejemplo-2', 'ejemplo-3', 'ejemplo-4'],
    abajo: ['ejemplo-5'],
  },
  {
    tema: 'lengua',
    frente: '¿Las mayúsculas llevan tilde?',
    dorso: 'Sí, igual que las minúsculas: ÁFRICA, Álvaro, ÉXITO.',
    estado: 'pendiente',
    autor: 'alumno',
    arriba: [],
    abajo: [],
  },
  {
    tema: 'general',
    frente: 'Si hoy es miércoles, ¿qué día será dentro de 10 días?',
    dorso: 'Sábado. Dentro de 7 días vuelve a ser miércoles, y 3 días después es sábado.',
    estado: 'pendiente',
    autor: 'ejemplo-6',
    arriba: ['ejemplo-1'],
    abajo: [],
  },
];

async function restaurarFlashcards(ids) {
  const id = (quien) => ids[quien] ?? quien;
  const ahora = Date.now();

  await RepasoFlashcard.deleteMany({});
  await Flashcard.deleteMany({});
  await Flashcard.insertMany(
    FLASHCARDS.map((f, i) => ({
      tema: f.tema,
      frente: f.frente,
      dorso: f.dorso,
      estado: f.estado,
      autor: id(f.autor),
      votosArriba: f.arriba.map(id),
      votosAbajo: f.abajo.map(id),
      demo: true,
      // un minuto entre una y otra, para que salgan siempre en el mismo orden
      fechaCreacion: new Date(ahora - i * 60000),
    }))
  );
}

// Tests ya hechos por el alumno de prueba, para que la lista de tests salga con
// progreso en varios temas. La nota es la del examen: (aciertos - fallos / 3) / preguntas * 10.
const INTENTOS = [
  { tema: 'convenio-propias', haceDias: 10, aciertos: 21, fallos: 6, enBlanco: 3 },
  { tema: 'prl-propias', haceDias: 8, aciertos: 16, fallos: 2, enBlanco: 2 },
  { tema: 'lengua-propias', haceDias: 7, aciertos: 19, fallos: 7, enBlanco: 4 },
  { tema: 'convenio-propias', haceDias: 6, aciertos: 15, fallos: 3, enBlanco: 2 },
  { tema: 'prl-examen', haceDias: 5, aciertos: 9, fallos: 4, enBlanco: 2 },
  { tema: 'mates-propias', haceDias: 4, aciertos: 6, fallos: 2, enBlanco: 2 },
  { tema: 'prl-propias', haceDias: 3, aciertos: 14, fallos: 4, enBlanco: 2 },
  { tema: 'lengua-examen', haceDias: 2, aciertos: 6, fallos: 3, enBlanco: 1 },
  { tema: 'ejemplo-1', haceDias: 1, aciertos: 16, fallos: 3, enBlanco: 1 },
];

// Las preguntas que salieron en esos tests (ids del banco publico de
// src/app/data/preguntas.ts): tantas por bloque como suman sus intentos.
// El simulacro no lleva memoria de vistas.
const VISTAS = {
  'convenio-propias': [
    14, 15, 521, 522, 523, 524, 525, 526, 527, 528, 529, 530, 531, 532, 533, 534, 535, 536, 537,
    538, 539, 540, 541, 542, 543, 544, 545, 546, 547, 548, 549, 550, 551, 552, 553, 554, 555,
    556, 557, 558, 559, 560, 561, 562, 563, 564, 565, 566, 567, 568,
  ],
  'prl-propias': [
    76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98,
    99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115,
  ],
  'prl-examen': [862, 863, 864, 865, 866, 867, 868, 869, 870, 871, 872, 873, 874, 875, 876],
  'lengua-propias': [
    26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 47, 48, 49,
    50, 1860, 1861, 1862, 1863, 1864, 1865,
  ],
  'lengua-examen': [973, 974, 975, 976, 977, 978, 979, 980, 981, 982],
  'mates-propias': [51, 52, 53, 54, 55, 56, 57, 58, 59, 60],
};

// Redondea igual que la pantalla del test: primero los puntos y luego la nota
const nota = ({ aciertos, fallos, enBlanco }) => {
  const puntos = Math.round((aciertos - fallos / 3) * 100) / 100;
  const sobre10 = (puntos / (aciertos + fallos + enBlanco)) * 10;
  return Math.max(0, Math.round(sobre10 * 100) / 100);
};

async function restaurarProgreso(ids) {
  await Progreso.deleteMany({});
  await Progreso.create({
    usuario: ids.alumno,
    email: CUENTAS.find((c) => c.rol === 'alumno').email,
    intentos: INTENTOS.map((i) => ({
      tema: i.tema,
      fecha: new Date(Date.now() - i.haceDias * 86400000).toISOString(),
      aciertos: i.aciertos,
      fallos: i.fallos,
      enBlanco: i.enBlanco,
      nota: nota(i),
    })),
    vistas: VISTAS,
  });
}

// Primero las cuentas, para que pase lo que pase despues se pueda entrar.
// Devuelve cuanto ha dejado de cada cosa.
async function restaurarTodo() {
  const baseDeDatos = await comprobarBaseDeDatos();
  const ids = await restaurarCuentas();
  await restaurarApuntes();
  await restaurarClases();
  await restaurarDudas();
  await restaurarFlashcards(ids);
  await restaurarProgreso(ids);

  return {
    baseDeDatos,
    cuentas: CUENTAS.length,
    apuntes: 1,
    clases: CLASES.length,
    dudas: DUDAS.length,
    flashcards: FLASHCARDS.length,
    intentos: INTENTOS.length,
  };
}

module.exports = { restaurarTodo, esBaseDeDemo };
