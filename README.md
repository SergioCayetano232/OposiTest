# OposiTest

[![Comprobaciones](https://github.com/SergioCayetano232/OposiTest/actions/workflows/comprobaciones.yml/badge.svg)](https://github.com/SergioCayetano232/OposiTest/actions/workflows/comprobaciones.yml)

Versión de demostración de una plataforma de estudio que hice para una academia que prepara
oposiciones (cliente real). Tiene las mismas pantallas y funciones, con otro diseño, datos de
ejemplo y sin usuarios ni datos reales.

**Demo:** https://oposi-test.vercel.app

![La lista de tests de la demo de OposiTest](docs/captura.png)

## Una demo con datos de ejemplo

Las cuentas, el apunte, las clases, las dudas y las flashcards son de ejemplo. Se puede tocar
lo que se quiera: cada noche, sobre las 3:00 UTC, un cron de Vercel deja la base de datos en su
estado inicial.

## Cómo entrar

En la pantalla de acceso hay dos botones que entran sin contraseña:

- **Entrar como alumno:** tests y simulacros, apuntes, clases, dudas y flashcards.
- **Entrar como administrador:** lo mismo y, además, el panel para crear cuentas, clases y
  dudas, y la revisión de las flashcards.

Las dos cuentas de prueba no se pueden cambiar ni borrar. En la demo no se suben archivos, y
lo que se crea tiene un tope y desaparece por la noche.

## Qué incluye

- Tests por tema sobre un banco de más de 2.100 preguntas y simulacros con reloj, puntuados
  como el examen: el acierto suma 1, el fallo resta ⅓ y en blanco no cuenta.
- Progreso guardado en el servidor, para seguir desde otro dispositivo.
- Apuntes en PDF que se descargan con una marca de agua con el nombre de quien los baja.
- Clases grabadas con enlaces de YouTube, dudas comunes y flashcards en grupo con repaso
  espaciado.
- Panel de administración y modo claro y oscuro.

## Tecnologías

- **Web:** Angular 20 y TypeScript, con CSS propio.
- **API:** funciones serverless de Vercel en `api/`, MongoDB con Mongoose, JWT, bcryptjs y
  pdf-lib para la marca de agua.
- **Restauración:** un cron de Vercel que llama a `api/restaurar.js`.

## Decisiones

- **Doce funciones, ni una más.** En el plan gratuito de Vercel cada archivo de `api/` es una función y solo caben doce por despliegue. La API está repartida para caber justa: el código común va en `api/_lib`, que no cuenta, y todo lo de las flashcards se resuelve en una sola función.
- **Sesión de 30 días que se comprueba en cada llamada.** Es una app de estudio, y tener que entrar cada pocas horas era lo que más molestaba. A cambio, el servidor no se fía solo del token: mira que la cuenta siga existiendo y toma el rol de la base de datos.
- **La marca de agua se pinta al descargar.** El apunte se guarda limpio y no hay una copia por alumno. Probé a proteger el PDF con contraseña y Acrobat lo daba por dañado, así que lo quité: lo que protege es que el apunte lleva escrito de quién salió. El DNI se guarda tapado, nunca entero.
- **Una demo que se puede romper.** Cualquiera entra como administrador, así que lo que se crea tiene un tope, las dos cuentas de prueba no se pueden cambiar y cada noche un cron lo deja todo como al principio. La restauración se niega a ejecutarse si la base de datos no lleva «demo» en el nombre.
- **El banco de preguntas no se descarga en la portada.** Son más de 2.100 preguntas y van en el propio código, así que se cargan al entrar a los tests y no antes.

## Ejecutarla en local

Hace falta Node 20.19 o superior, una base de datos de MongoDB que lleve «demo» en el nombre
y la CLI de Vercel, que se usa con `npx`.

```bash
git clone https://github.com/SergioCayetano232/OposiTest.git
cd OposiTest
npm install
cp .env.example .env     # y rellena los valores
npm run restaurar-demo   # crea las cuentas y los datos de ejemplo
npx vercel dev           # web y API en http://localhost:3000
```

La primera vez, `vercel dev` pide iniciar sesión en Vercel y enlazar el proyecto. En Windows
necesita el Modo de programador activado.

## Aviso

Sin relación con ningún organismo oficial. El código está publicado como muestra de mi
trabajo. No tiene licencia de uso.
