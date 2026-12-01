// POST /api/auth/login -> comprueba email y contraseña, y devuelve el token
// POST /api/auth/login { demo: 'alumno' | 'admin' } -> entra en una cuenta de prueba
const bcrypt = require('bcryptjs');

const conectarMongo = require('../_lib/mongo.js');
const Usuario = require('../_lib/Usuario.js');
const { crearToken, prepararCors } = require('../_lib/auth.js');

// Hash de mentira contra el que comparar cuando el email no existe.
// Asi el login tarda lo mismo exista o no, y nadie averigua quien tiene cuenta.
const HASH_SEÑUELO = bcrypt.hashSync('contraseña que nadie va a usar', 10);

const ROLES_DEMO = ['alumno', 'admin'];

module.exports = async (req, res) => {
  if (prepararCors(req, res)) return;

  if (req.method !== 'POST') {
    return res.status(405).send({ codigo: 14, mensaje: 'metodo no permitido' });
  }

  try {
    const { email, password, demo } = req.body ?? {};

    // Los botones de la demo no mandan contraseña: solo el rol. Las cuentas de
    // prueba tienen una contraseña al azar que no conoce nadie.
    if (demo !== undefined) {
      if (!ROLES_DEMO.includes(demo)) {
        return res.status(400).send({ codigo: 1, mensaje: 'esa cuenta de prueba no existe' });
      }
      await conectarMongo();
      const usuario = await Usuario.findOne({ demo: true, rol: demo });
      if (!usuario) {
        return res.status(503).send({ codigo: 9, mensaje: 'la demo se esta restaurando, prueba en un momento' });
      }
      return enviarSesion(res, usuario);
    }

    if (!email || !password) {
      return res.status(400).send({ codigo: 1, mensaje: 'faltan el email o la contraseña' });
    }

    await conectarMongo();

    const emailNormalizado = email.trim().toLowerCase();
    const usuario = await Usuario.findOne({ email: emailNormalizado });

    // Aunque el email no exista comparamos igual contra un hash falso, para
    // que la respuesta tarde lo mismo y nadie deduzca quien esta registrado
    const hashAComparar = usuario ? usuario.password : HASH_SEÑUELO;
    const passwordCorrecta = bcrypt.compareSync(password, hashAComparar);

    if (!usuario || !passwordCorrecta) {
      return res.status(401).send({ codigo: 7, mensaje: 'Usuario o contraseña incorrectos. Revísalos y vuelve a intentarlo.' });
    }

    if (!usuario.verificado) {
      return res.status(403).send({ codigo: 8, mensaje: 'tu cuenta todavia no esta activada' });
    }

    enviarSesion(res, usuario);
  } catch (error) {
    console.log(`Error en el login: ${error.message}`);
    res.status(500).send({ codigo: 9, mensaje: 'error al iniciar sesion' });
  }
};

// El rol viaja dentro del token: asi el servidor sabe quien es admin
function enviarSesion(res, usuario) {
  const token = crearToken({
    idUsuario: usuario._id.toString(),
    email: usuario.email,
    rol: usuario.rol,
  });

  res.status(200).send({
    codigo: 0,
    mensaje: 'has entrado correctamente',
    token,
    usuario: { email: usuario.email, rol: usuario.rol, nombre: usuario.nombre },
  });
}
