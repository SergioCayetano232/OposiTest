# OposiTest 🎯

App de tests para preparar la oposición de Auxiliar de Producción de la FNMT.
La empecé a hacer al ponerme a estudiar la mía: quería poder hacer tests
infinitos de cada tema y simulacros que puntúen exactamente como el examen
real, sin depender de apps de pago.

**Pruébala aquí:** https://oposi-test.vercel.app

## Qué hace

- Tests de 20 preguntas por tema: convenio colectivo, prevención de riesgos
  laborales, lengua y matemáticas.
- Cada tema tiene dos bloques separados: preguntas propias y preguntas de
  exámenes oficiales, por si quieres centrarte solo en las que ya han caído.
- Las preguntas salen barajadas, y las tres opciones de cada una también, así
  que no te acabas aprendiendo la posición de la respuesta.
- Va llevando la cuenta de las que ya te han salido para no repetírtelas hasta
  que agotes el tema.
- Se puede dejar una pregunta en blanco, igual que en el examen.
- Dos simulacros con reloj: uno de práctica (50 preguntas de todo, 60 minutos)
  y otro de examen real (100 preguntas oficiales, 2 horas). Si se acaba el
  tiempo se corrige solo.
- Corrección con la puntuación real de la convocatoria: los aciertos suman 1,
  los fallos restan 1/3 y las blancas no puntúan.
- Repaso de falladas: cada error con la respuesta correcta marcada y una
  explicación con su artículo o norma de referencia.
- En las preguntas de comprensión lectora puedes abrir el texto (la
  Constitución o el fragmento que toque) sin salir de la pregunta.
- Guarda tus intentos y tu mejor nota por tema.
- Modo claro y oscuro. La primera vez coge el que tengas puesto en el sistema.

## Cuenta y acceso

Para entrar hay que crearse una cuenta con correo y contraseña. Al registrarte
llega un código de 6 dígitos al email y hasta que no lo metes no se activa la
cuenta, así que no se cuelan correos inventados. El código caduca a los 10
minutos.

Las contraseñas se guardan hasheadas con bcrypt, y el código del email
también. La sesión se mantiene con un token JWT.

## El banco de preguntas

Ahora mismo hay algo más de 1.900 preguntas repartidas entre los cuatro temas.
Una parte son propias, redactadas a partir del temario oficial que publica la
FNMT (el XI Convenio Colectivo y el manual de PRL) más contenido de lengua y
matemáticas de nivel de examen; la otra parte son preguntas de exámenes
oficiales anteriores. Cada explicación cita el artículo o la norma de donde
sale la respuesta.

El banco está en un archivo de datos con un formato sencillo, pensado para
poder ir añadiendo tandas nuevas según avanzo con el temario.

## Con qué está hecha

**La web:**

- **Angular** (componentes standalone, signals, servicios, rutas con
  parámetros y guards)
- **TypeScript**
- **CSS** sin librerías
- **localStorage** para las estadísticas y la sesión

**El servidor:**

- **Node** con **Express**
- **MongoDB Atlas** con **Mongoose**
- **Mailjet** para mandar los correos con el código
- **bcrypt** y **JWT**

## Ejecutarla en local

Hacen falta Node 20 o superior y una cuenta de MongoDB Atlas y otra de Mailjet
(las dos tienen plan gratuito de sobra para esto).

Primero el servidor:

```bash
git clone https://github.com/SergioCayetano232/OposiTest.git
cd OposiTest
cd backend
npm install
cp .env.example .env
```

Abre el `.env` y rellena los huecos: la cadena de conexión de Mongo, las dos
claves de Mailjet, el correo desde el que salen los emails y una frase larga
cualquiera para firmar los tokens. Luego:

```bash
npm run dev
```

Debería decir que se ha conectado a Mongo y que escucha en el puerto 3000.
Para comprobarlo, http://localhost:3000/ping.

Y en otra terminal, desde la carpeta del proyecto, la web:

```bash
npm install
ng serve
```

Abrir http://localhost:4200.

## Sobre esta versión

Esto es la beta. La hice como prueba antes de montar la versión buena, y se ha
quedado aquí como muestra de cómo funciona.

La versión final está en un repositorio privado.

## Aviso

Proyecto personal, sin ninguna relación con la FNMT-RCM ni con ningún
organismo oficial. Las preguntas de examen salen de convocatorias públicas y
el resto están redactadas a partir del temario que publica la propia FNMT.
