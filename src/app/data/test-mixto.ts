import { Pregunta } from '../models/pregunta';

// Test mixto de ejemplo: casos algo más largos que mezclan cálculo, lengua y
// razonamiento. Tiene su propio ciclo de "vistas".
export const TEST_MIXTO: Pregunta[] = [
  {
    id: 9301,
    tema: 'mates',
    fuente: 'propias',
    enunciado:
      'Una tienda compra un artículo por 40 € y lo vende ganando un 30 %. Más tarde lo rebaja un 10 % sobre ese precio de venta. ¿Cuánto cuesta ahora?',
    opciones: ['46,80 €', '48,00 €', '52,00 €'],
    correcta: 0,
    explicacion: 'Precio de venta: 40 × 1,30 = 52 €. Con la rebaja: 52 × 0,90 = 46,80 €.',
  },
  {
    id: 9302,
    tema: 'mates',
    fuente: 'propias',
    enunciado:
      'Ana lee 25 páginas al día. Si empieza hoy un libro de 340 páginas, ¿cuántos días necesita para terminarlo?',
    opciones: ['13 días', '14 días', '15 días'],
    correcta: 1,
    explicacion: '340 ÷ 25 = 13,6: en 13 días no le da, así que necesita 14.',
  },
  {
    id: 9303,
    tema: 'mates',
    fuente: 'propias',
    enunciado:
      'Una persona entra a trabajar a las 7:45 y sale a las 15:15, con un descanso de 30 minutos que no cuenta como trabajo. ¿Cuánto tiempo trabaja?',
    opciones: ['7 horas', '7 h 30 min', '8 horas'],
    correcta: 0,
    explicacion: 'De 7:45 a 15:15 van 7 h 30 min; sin el descanso quedan 7 horas.',
  },
  {
    id: 9304,
    tema: 'lengua',
    fuente: 'propias',
    enunciado: 'En la frase "Me lo dijo ayer", ¿qué función cumple "lo"?',
    opciones: ['Sujeto', 'Complemento directo', 'Complemento indirecto'],
    correcta: 1,
    explicacion: '"Lo" sustituye a lo que se dijo: es el complemento directo. "Me" es el indirecto.',
  },
  {
    id: 9305,
    tema: 'lengua',
    fuente: 'propias',
    enunciado: '¿En qué oración está bien escrito "porque"?',
    opciones: ['No sé el porque de su enfado', 'Vino porque quería verte', '¿Porque no vienes?'],
    correcta: 1,
    explicacion:
      '"Porque" junto y sin tilde introduce una causa. En las otras irían "el porqué" y "¿Por qué…?".',
  },
  {
    id: 9306,
    tema: 'mates',
    fuente: 'propias',
    enunciado:
      'Un grifo llena un depósito en 6 horas y otro lo llena en 3. Si se abren los dos a la vez, ¿cuánto tardan?',
    opciones: ['2 horas', '4 horas', '4 h 30 min'],
    correcta: 0,
    explicacion: 'En una hora llenan 1/6 + 1/3 = 1/2 del depósito, así que tardan 2 horas.',
  },
  {
    id: 9307,
    tema: 'general',
    fuente: 'propias',
    enunciado:
      'En una fila, Luis está delante de Marta y detrás de Pedro. Marta está delante de Sara. ¿Quién va el último?',
    opciones: ['Marta', 'Sara', 'Luis'],
    correcta: 1,
    explicacion: 'El orden es Pedro, Luis, Marta y Sara.',
  },
  {
    id: 9308,
    tema: 'mates',
    fuente: 'propias',
    enunciado: 'En un plano a escala 1:50, una pared mide 8 cm. ¿Cuánto mide en realidad?',
    opciones: ['4 m', '40 m', '0,4 m'],
    correcta: 0,
    explicacion: '8 cm × 50 = 400 cm, que son 4 metros.',
  },
  {
    id: 9309,
    tema: 'mates',
    fuente: 'propias',
    enunciado:
      'Un precio sube un 10 % y, después, el nuevo precio baja un 10 %. ¿Cómo queda respecto al inicial?',
    opciones: ['Igual', 'Un 1 % más barato', 'Un 1 % más caro'],
    correcta: 1,
    explicacion: '1,10 × 0,90 = 0,99: queda en el 99 % del precio inicial.',
  },
  {
    id: 9310,
    tema: 'lengua',
    fuente: 'propias',
    enunciado: 'Completa: "Quiero que ___ vengas a la reunión".',
    opciones: ['tu', 'tú', 'tù'],
    correcta: 1,
    explicacion: '"Tú" es pronombre personal y lleva tilde diacrítica; "tu" sin tilde es posesivo.',
  },
  {
    id: 9311,
    tema: 'general',
    fuente: 'propias',
    enunciado:
      'Si 5 máquinas hacen 5 piezas en 5 minutos, ¿cuántas piezas harán 100 máquinas en 100 minutos?',
    opciones: ['100', '500', '2.000'],
    correcta: 2,
    explicacion:
      'Cada máquina hace una pieza cada 5 minutos: en 100 minutos, 20 piezas. Por 100 máquinas, 2.000.',
  },
  {
    id: 9312,
    tema: 'mates',
    fuente: 'propias',
    enunciado:
      'Las notas de cuatro exámenes son 6, 7, 8 y una que falta. Si la media es 7,5, ¿qué nota falta?',
    opciones: ['8', '9', '10'],
    correcta: 1,
    explicacion: 'Las cuatro tienen que sumar 7,5 × 4 = 30, y 30 − 21 = 9.',
  },
  {
    id: 9313,
    tema: 'mates',
    fuente: 'propias',
    enunciado:
      'En una empresa de 120 personas, el 35 % trabaja en el turno de noche. ¿Cuántas trabajan de día?',
    opciones: ['42', '78', '85'],
    correcta: 1,
    explicacion: 'De noche trabajan 120 × 0,35 = 42 personas; de día, 120 − 42 = 78.',
  },
  {
    id: 9314,
    tema: 'lengua',
    fuente: 'propias',
    enunciado: 'Señala la palabra que está mal escrita.',
    opciones: ['Absorber', 'Absolver', 'Absorver'],
    correcta: 2,
    explicacion: '"Absorber" se escribe con b en las dos sílabas; "absolver" es otra palabra y está bien.',
  },
  {
    id: 9315,
    tema: 'general',
    fuente: 'propias',
    enunciado: 'Un reloj adelanta 2 minutos cada hora. ¿Cuánto habrá adelantado al cabo de un día?',
    opciones: ['24 minutos', '48 minutos', '1 h 12 min'],
    correcta: 1,
    explicacion: '24 horas × 2 minutos = 48 minutos.',
  },
];
