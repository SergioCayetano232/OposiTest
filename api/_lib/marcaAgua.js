// Le pone a un PDF de apuntes la marca de agua del alumno que lo descarga.
// El apunte se guarda limpio y la marca se pinta al vuelo, asi que no hay
// una copia guardada por alumno.
//
// El PDF NO se protege con contraseña. Se probo, y el cerrojo que sabe poner
// la libreria Acrobat no lo traga: daba "el archivo esta dañado" o "hay un
// error en esta pagina", justo lo que le pasaba a los alumnos. Ademas nunca
// impidio abrir ni leer el apunte, solo pedia por favor que no se editara, y
// eso cualquier web gratuita lo quita en dos clics. Lo que de verdad protege
// es la marca: si un apunte acaba circulando, lleva escrito de quien salio.
const {
  PDFDocument,
  PDFName,
  StandardFonts,
  rgb,
  beginText,
  drawObject,
  endText,
  popGraphicsState,
  pushGraphicsState,
  rotateRadians,
  scale,
  setFillingColor,
  setFontAndSize,
  setGraphicsState,
  showText,
  translate,
} = require('pdf-lib');
const logoEnTexto = require('./logoMarca.js');

// El logo de OposiTest, ya achicado para que no engorde el PDF. Se le pasa
// a pdf-lib en formato "data:" y lo descifra el: asi no dependemos de como
// haga Buffer las cosas en el servidor de Vercel, que no es el mismo Node.
const LOGO = `data:image/jpeg;base64,${logoEnTexto}`;

// La tinta de OposiTest (#0B6E63), que pdf-lib la quiere de 0 a 1
const TINTA = rgb(0x0b / 255, 0x6e / 255, 0x63 / 255);

// Aqui se toca si se quiere la marca mas grande, mas junta o mas visible
const ESTILO = {
  angulo: 30,
  opacidad: 0.09,
  tamanoTexto: 11,
  separacionX: 110, // hueco entre una marca y la siguiente de su fila
  separacionY: 115, // distancia entre filas
  tamanoLogo: 26, // lo que mide el logo de lado
  huecoLogo: 10, // separacion entre el logo y el texto que va detras
};

// El texto que se repite: "Nombre Apellidos · ***12345X". Si el alumno aun no
// tiene DNI puesto, sale solo con el nombre.
const lineaMarca = (alumno) => {
  const nombre = (alumno.nombre || alumno.email || '').trim();
  const dni = (alumno.dni || '').trim();
  return dni ? `${nombre} · ${dni}` : nombre;
};

// Las ordenes de dibujo de una marca suelta. Se escriben a mano (y no con
// drawText/drawImage) porque esos apuntan la fuente y el logo en la hoja cada
// vez que se llaman, y aqui se llaman ochenta veces por hoja.
const ordenesTexto = (nombreFuente, texto, x, y, radianes, fuente) => [
  pushGraphicsState(),
  translate(x, y),
  rotateRadians(radianes),
  setFillingColor(TINTA),
  // El texto va dentro de un bloque BT...ET. Sin el, Acrobat no lo pinta (se
  // veia el logo y no el nombre); el navegador se lo perdona y lo pinta igual.
  beginText(),
  setFontAndSize(nombreFuente, ESTILO.tamanoTexto),
  showText(fuente.encodeText(texto)),
  endText(),
  popGraphicsState(),
];

const ordenesLogo = (nombreLogo, x, y, radianes) => [
  pushGraphicsState(),
  translate(x, y),
  rotateRadians(radianes),
  scale(ESTILO.tamanoLogo, ESTILO.tamanoLogo),
  drawObject(nombreLogo),
  popGraphicsState(),
];

// Devuelve el PDF con la marca ya puesta: se le pasa el apunte limpio y el
// alumno (su nombre y su DNI), y sale listo para mandarselo.
async function marcarPdf(pdfOriginal, alumno) {
  const texto = lineaMarca(alumno);
  if (!texto) throw new Error('no hay datos del alumno para la marca');

  const pdf = await PDFDocument.load(pdfOriginal);
  const fuente = await pdf.embedFont(StandardFonts.HelveticaBold);
  const anchoTexto = fuente.widthOfTextAtSize(texto, ESTILO.tamanoTexto);

  // El logo es un adorno: lo que de verdad protege el apunte es el nombre con
  // el DNI. Si por lo que sea no se pudiera meter la imagen, se marca igual
  // solo con el texto en vez de dejar al alumno sin su PDF.
  let logo = null;
  try {
    logo = await pdf.embedJpg(LOGO);
  } catch (error) {
    console.log(`La marca va sin logo: ${error.message}`);
  }

  // Cada marca es el logo con el nombre detras, asi que ocupa las dos cosas
  const anchoLogo = logo ? ESTILO.tamanoLogo + ESTILO.huecoLogo : 0;
  const anchoMarca = anchoLogo + anchoTexto;

  // De una marca a la siguiente. Se mide asi para que un nombre largo no
  // se monte encima del de al lado.
  const pasoX = anchoMarca + ESTILO.separacionX;

  // Como todo va inclinado, el texto no queda a la derecha del logo sino un
  // poco mas arriba. Estas dos cuentas dicen cuanto hay que subirlo y correrlo.
  const radianes = (ESTILO.angulo * Math.PI) / 180;
  const avanceX = Math.cos(radianes) * anchoLogo;
  const avanceY = Math.sin(radianes) * anchoLogo;

  for (const pagina of pdf.getPages()) {
    const { width, height } = pagina.getSize();
    let fila = 0;

    // La fuente y el logo se apuntan UNA vez por hoja y luego se nombran.
    //
    // Si no, cada drawText y cada drawImage los vuelve a apuntar: en una hoja
    // entran unas 80 marcas, asi que la misma Helvetica acababa anotada 80
    // veces y el logo 40, y en un tema de 10 hojas eso son mas de 800 apuntes
    // repetidos. Acrobat lleva la cuenta al abrir, ve el disparate y lo da por
    // dañado; Chrome y la Vista Previa se lo tragan igual, que es por lo que el
    // fallo solo se veia en Acrobat.
    const nombreFuente = PDFName.of('MarcaAguaFuente');
    pagina.node.setFontDictionary(nombreFuente, fuente.ref);

    const nombreLogo = logo ? PDFName.of('MarcaAguaLogo') : null;
    if (logo) pagina.node.setXObject(nombreLogo, logo.ref);

    // La transparencia va tambien una sola vez, en su propio apunte, y se
    // aplica al bloque entero en lugar de repetirse en cada marca.
    const nombreOpacidad = PDFName.of('MarcaAguaOpacidad');
    pagina.node.setExtGState(
      nombreOpacidad,
      pdf.context.obj({ Type: 'ExtGState', ca: ESTILO.opacidad, CA: ESTILO.opacidad })
    );

    // Todas las marcas de la hoja se juntan aqui y se vuelcan de una vez
    const marcas = [];

    // Se empieza y se acaba fuera de la hoja. Si no, al ir en diagonal las
    // esquinas se quedarian sin marcar.
    for (let y = -ESTILO.separacionY; y < height + ESTILO.separacionY; y += ESTILO.separacionY) {
      // Una fila si y otra no van corridas media marca, para que no queden
      // en columnas rectas sino al tresbolillo
      const desplace = fila % 2 === 0 ? 0 : pasoX / 2;
      fila++;

      for (let x = -pasoX; x < width + pasoX; x += pasoX) {
        const inicio = x + desplace;

        if (nombreLogo) {
          marcas.push(...ordenesLogo(nombreLogo, inicio, y, radianes));
        }

        marcas.push(
          ...ordenesTexto(nombreFuente, texto, inicio + avanceX, y + avanceY, radianes, fuente)
        );
      }
    }

    // Un solo bloque por hoja, con la transparencia puesta una vez para todas
    pagina.pushOperators(
      pushGraphicsState(),
      setGraphicsState(nombreOpacidad),
      ...marcas,
      popGraphicsState()
    );
  }

  return await pdf.save();
}

module.exports = { marcarPdf, ESTILO };
