// Utilidades que comparten todas las funciones: tokens, CORS y permisos
const jwt = require('jsonwebtoken');
const conectarMongo = require('./mongo.js');
const Usuario = require('./Usuario.js');

// El token guarda quien eres y va firmado con la clave secreta del servidor.
// 30 dias: esto es una app de estudio, no un banco, y obligar a entrar cada 12 horas
// era la mayor molestia para el alumno.
const crearToken = (payload, opciones = { expiresIn: '30d' }) => {
  return jwt.sign(payload, process.env.FIRMA_JWT_SERVER, opciones);
};

// Devuelve el contenido del token, o null si es falso o ha caducado
const verificarToken = (token) => {
  try {
    return jwt.verify(token, process.env.FIRMA_JWT_SERVER);
  } catch {
    return null;
  }
};

// El token viaja como "Authorization: Bearer xxxxx"
const extraerToken = (req) => {
  return req.headers['authorization']?.split(' ')[1] ?? null;
};

// Permite que el Angular llame a estas funciones desde su dominio.
// Devuelve true si la peticion era el "preflight" y ya esta contestada.
const prepararCors = (req, res) => {
  const permitido = process.env.URL_FRONTEND || '*';
  res.setHeader('Access-Control-Allow-Origin', permitido);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');

  // El navegador pregunta antes con OPTIONS; le decimos que si y cortamos
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }

  return false;
};

// Comprueba que quien llama tiene sesion (sea alumno o admin). Devuelve el
// usuario del token, o null si no la tiene (en ese caso ya ha respondido).
//
// No basta con que el token sea bueno: dura 30 dias, y la cuenta puede haberse
// borrado antes (desde el panel o en la restauracion de la noche). Por eso se
// mira que siga existiendo, y el rol se toma de la base de datos y no del token.
const exigirSesion = async (req, res) => {
  const contenido = verificarToken(extraerToken(req));

  if (!contenido) {
    res.status(401).send({ codigo: 10, mensaje: 'necesitas iniciar sesion' });
    return null;
  }

  try {
    await conectarMongo();
    const cuenta = await Usuario.findById(contenido.idUsuario).select('rol').lean();

    if (!cuenta) {
      res.status(401).send({ codigo: 10, mensaje: 'necesitas iniciar sesion' });
      return null;
    }

    return { ...contenido, rol: cuenta.rol };
  } catch (error) {
    console.log(`Error al comprobar la sesion: ${error.message}`);
    res.status(500).send({ codigo: 9, mensaje: 'error al comprobar la sesion' });
    return null;
  }
};

// Comprueba que quien llama es admin. Devuelve el usuario, o null si no lo es
// (en ese caso ya ha respondido con el error).
const exigirAdmin = async (req, res) => {
  const usuario = await exigirSesion(req, res);
  if (!usuario) return null;

  if (usuario.rol !== 'admin') {
    res.status(403).send({ codigo: 11, mensaje: 'no tienes permiso para esto' });
    return null;
  }

  return usuario;
};

// Al menos 8 caracteres, con una letra y un numero
const REGEX_PASSWORD = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

// Lo que enseñamos de cada usuario en el panel (nunca la contraseña)
const CAMPOS_VISIBLES = 'email nombre dni rol verificado demo fechaCreacion';

// Reglas de la demo para las cuentas que crea el admin de prueba: el panel es
// publico, asi que nada de correos reales ni de textos kilometricos.
const DOMINIO_DEMO = '@example.com';
const MAX_EMAIL = 100;
const MAX_NOMBRE = 80;
// bcrypt solo mira los primeros 72 bytes: lo que pase de ahi no cuenta
const MAX_PASSWORD = 72;

// Revisa el correo de una cuenta nueva. Devuelve { email } ya normalizado o { error }.
const validarEmailDemo = (valor) => {
  const email = (valor ?? '').trim().toLowerCase();
  if (email.length > MAX_EMAIL) {
    return { error: `el correo no puede pasar de ${MAX_EMAIL} caracteres` };
  }
  if (!email.endsWith(DOMINIO_DEMO) || email.length === DOMINIO_DEMO.length) {
    return { error: `en la demo el correo tiene que acabar en ${DOMINIO_DEMO}` };
  }
  return { email };
};

// Revisa el nombre y la contraseña. Solo mira lo que llega: undefined es "no se cambia".
const validarDatosCuenta = ({ nombre, password }) => {
  if (nombre !== undefined && String(nombre).trim().length > MAX_NOMBRE) {
    return { error: `el nombre no puede pasar de ${MAX_NOMBRE} caracteres` };
  }
  if (password !== undefined && String(password).length > MAX_PASSWORD) {
    return { error: `la contraseña no puede pasar de ${MAX_PASSWORD} caracteres` };
  }
  return {};
};

// El DNI se guarda tapado: tres asteriscos, cinco cifras y la letra (***12345X).
// Se pide asi a proposito para no tener el DNI entero en la base de datos.
const REGEX_DNI_TAPADO = /^\*{3}\d{5}[A-Z]$/;

// Revisa el DNI que llega del panel. Vacio vale: hay alumnos a los que aun no
// se lo hemos pedido, y sus apuntes saldran marcados solo con el nombre.
const validarDni = (valor) => {
  const dni = (valor ?? '').trim().toUpperCase();
  if (!dni) return { dni: '' };

  if (!REGEX_DNI_TAPADO.test(dni)) {
    return { error: 'el DNI se escribe tapado, con el formato ***12345X' };
  }

  return { dni };
};

// Enlaces de YouTube que damos por buenos: youtube.com/watch?v=, youtu.be/,
// /embed/ y /live/. Se exige YouTube a proposito, para que no se cuele
// cualquier enlace pegado por error.
const REGEX_YOUTUBE =
  /^https:\/\/(www\.)?(youtube\.com\/(watch\?v=|embed\/|live\/)|youtu\.be\/)[\w-]{6,}/;

// Topes de la demo: el panel es publico y no queremos textos kilometricos
const MAX_TITULO_CLASE = 120;
const MAX_DESCRIPCION_CLASE = 500;
const MAX_DATO_CLASE = 40; // fecha y duracion

// Revisa los datos de una clase que llegan del panel. Devuelve el objeto ya
// limpio y listo para guardar, o { error } con lo que esta mal.
const validarClase = (cuerpo) => {
  const numero = Number(cuerpo.numero);
  // Sin parte, se da por hecho que la clase es un solo video
  const parte = cuerpo.parte === undefined || cuerpo.parte === null ? 1 : Number(cuerpo.parte);
  const titulo = (cuerpo.titulo ?? '').trim();
  const url = (cuerpo.url ?? '').trim();
  const descripcion = (cuerpo.descripcion ?? '').trim();
  const fecha = (cuerpo.fecha ?? '').trim();
  const duracion = (cuerpo.duracion ?? '').trim();

  if (!Number.isInteger(numero) || numero < 1) {
    return { error: 'el numero de clase tiene que ser un entero mayor que 0' };
  }

  if (!Number.isInteger(parte) || parte < 1) {
    return { error: 'la parte tiene que ser un entero mayor que 0' };
  }

  if (!titulo) {
    return { error: 'hace falta un titulo para la clase' };
  }

  if (titulo.length > MAX_TITULO_CLASE) {
    return { error: `el titulo no puede pasar de ${MAX_TITULO_CLASE} caracteres` };
  }

  if (descripcion.length > MAX_DESCRIPCION_CLASE) {
    return { error: `la descripcion no puede pasar de ${MAX_DESCRIPCION_CLASE} caracteres` };
  }

  if (fecha.length > MAX_DATO_CLASE || duracion.length > MAX_DATO_CLASE) {
    return { error: `la fecha y la duracion no pueden pasar de ${MAX_DATO_CLASE} caracteres` };
  }

  if (!REGEX_YOUTUBE.test(url)) {
    return { error: 'el enlace tiene que ser de YouTube (youtube.com o youtu.be)' };
  }

  return {
    numero,
    parte,
    titulo,
    url,
    descripcion,
    fecha,
    duracion,
  };
};

// Bloques a los que puede pertenecer una duda. Son los mismos que los tests,
// mas los que aun estan por venir (conducta y compliance) para no tener que
// tocar esto cuando se activen, y un "general" para lo que no encaje.
const TEMAS_DUDA = [
  'convenio',
  'prl',
  'lengua',
  'mates',
  'igualdad',
  'conducta',
  'compliance',
  'general',
];

// Topes de la demo para las dudas
const MAX_ASUNTO_DUDA = 200;
const MAX_RESPUESTA_DUDA = 2000;

// Revisa los datos de una duda que llegan del panel. Devuelve el objeto ya
// limpio y listo para guardar, o { error } con lo que esta mal.
const validarDuda = (cuerpo) => {
  const tema = (cuerpo.tema ?? '').trim();
  const asunto = (cuerpo.asunto ?? '').trim();
  const respuesta = (cuerpo.respuesta ?? '').trim();

  if (!TEMAS_DUDA.includes(tema)) {
    return { error: 'el tema elegido no es valido' };
  }

  if (!asunto) {
    return { error: 'hace falta un asunto para la duda' };
  }

  if (asunto.length > MAX_ASUNTO_DUDA) {
    return { error: `el asunto no puede pasar de ${MAX_ASUNTO_DUDA} caracteres` };
  }

  if (!respuesta) {
    return { error: 'hace falta escribir la respuesta' };
  }

  if (respuesta.length > MAX_RESPUESTA_DUDA) {
    return { error: `la respuesta no puede pasar de ${MAX_RESPUESTA_DUDA} caracteres` };
  }

  return { tema, asunto, respuesta };
};

// Tope de lo que puede pesar un apunte. Mongo aguanta 16 MB por documento y
// el base64 abulta un tercio mas, asi que 10 MB de PDF entran con sitio de sobra.
const MAX_BYTES_APUNTE = 10 * 1024 * 1024;

// Revisa los datos de un apunte que llegan del panel. El PDF viaja en base64
// dentro del JSON, que es lo que manda el navegador al leer el fichero.
const validarApunte = (cuerpo) => {
  const tema = (cuerpo.tema ?? '').trim();
  const titulo = (cuerpo.titulo ?? '').trim();
  const contenido = (cuerpo.contenido ?? '').trim();

  if (!TEMAS_DUDA.includes(tema)) {
    return { error: 'el tema elegido no es valido' };
  }

  if (!titulo) {
    return { error: 'hace falta un titulo para el apunte' };
  }

  if (!contenido) {
    return { error: 'hace falta subir el PDF' };
  }

  // Lo que ocupa de verdad el PDF, quitando lo que abulta el base64
  const bytes = Math.floor((contenido.length * 3) / 4);

  if (bytes > MAX_BYTES_APUNTE) {
    return { error: 'el PDF no puede pasar de 10 MB' };
  }

  // Todo PDF empieza por "%PDF", que en base64 son estas cuatro letras
  if (!contenido.startsWith('JVBERi')) {
    return { error: 'el fichero tiene que ser un PDF' };
  }

  return {
    tema,
    titulo,
    descripcion: (cuerpo.descripcion ?? '').trim(),
    contenido,
    bytes,
  };
};

module.exports = {
  crearToken,
  verificarToken,
  extraerToken,
  prepararCors,
  exigirSesion,
  exigirAdmin,
  REGEX_PASSWORD,
  CAMPOS_VISIBLES,
  validarEmailDemo,
  validarDatosCuenta,
  validarDni,
  validarClase,
  TEMAS_DUDA,
  validarDuda,
  validarApunte,
};
