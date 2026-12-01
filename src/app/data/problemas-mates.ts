import { Pregunta } from '../models/pregunta';

// Problemas de matemáticas de ejemplo para la demo, con su propio ciclo de
// "vistas". Los ids van aparte del banco general.
export const PROBLEMAS_MATES: Pregunta[] = [
  {
    id: 9001,
    tema: 'mates',
    fuente: 'propias',
    enunciado: 'Un tren recorre 300 km en 2 horas y media. ¿Cuál es su velocidad media?',
    opciones: ['110 km/h', '120 km/h', '125 km/h'],
    correcta: 1,
    explicacion: '300 km ÷ 2,5 h = 120 km/h.',
  },
  {
    id: 9002,
    tema: 'mates',
    fuente: 'propias',
    enunciado: 'Se reparten 900 € entre tres personas en proporción 1 : 2 : 3. ¿Cuánto recibe la que más?',
    opciones: ['300 €', '450 €', '500 €'],
    correcta: 1,
    explicacion: 'Hay 1 + 2 + 3 = 6 partes de 150 €. La que más recibe se lleva 3 partes: 450 €.',
  },
  {
    id: 9003,
    tema: 'mates',
    fuente: 'propias',
    enunciado: 'Un rectángulo tiene 48 m² de superficie y 6 m de ancho. ¿Cuánto mide su perímetro?',
    opciones: ['28 m', '24 m', '32 m'],
    correcta: 0,
    explicacion: 'El largo es 48 ÷ 6 = 8 m. Perímetro: 2 × (8 + 6) = 28 m.',
  },
  {
    id: 9004,
    tema: 'mates',
    fuente: 'propias',
    enunciado: 'Si 3 bolígrafos cuestan 2,40 €, ¿cuánto cuestan 8?',
    opciones: ['6,00 €', '6,40 €', '7,20 €'],
    correcta: 1,
    explicacion: 'Cada bolígrafo cuesta 2,40 ÷ 3 = 0,80 €, y 8 × 0,80 = 6,40 €.',
  },
  {
    id: 9005,
    tema: 'mates',
    fuente: 'propias',
    enunciado: '¿Qué interés genera un capital de 2.000 € al 3 % simple anual durante 2 años?',
    opciones: ['60 €', '120 €', '180 €'],
    correcta: 1,
    explicacion: 'Interés simple: 2.000 × 0,03 × 2 = 120 €.',
  },
  {
    id: 9006,
    tema: 'mates',
    fuente: 'propias',
    enunciado: '¿Cuántos trozos de 25 cm salen de una barra de 2,5 m?',
    opciones: ['8', '10', '12'],
    correcta: 1,
    explicacion: '2,5 m son 250 cm, y 250 ÷ 25 = 10 trozos.',
  },
  {
    id: 9007,
    tema: 'mates',
    fuente: 'propias',
    enunciado:
      'Se mezclan 4 litros de pintura de 6 €/L con 6 litros de 11 €/L. ¿Cuánto cuesta el litro de la mezcla?',
    opciones: ['8,50 €', '9,00 €', '9,50 €'],
    correcta: 1,
    explicacion: 'La mezcla cuesta 4 × 6 + 6 × 11 = 90 € y son 10 litros: 9 € el litro.',
  },
  {
    id: 9008,
    tema: 'mates',
    fuente: 'propias',
    enunciado:
      'En un test de 60 preguntas donde cada fallo resta 1/3, aciertas 42 y fallas 12. ¿Cuántos puntos sacas?',
    opciones: ['38', '40', '42'],
    correcta: 0,
    explicacion: '42 − 12 ÷ 3 = 42 − 4 = 38 puntos. Las que se dejan en blanco no restan.',
  },
  {
    id: 9009,
    tema: 'mates',
    fuente: 'propias',
    enunciado:
      'Un padre tiene el triple de edad que su hijo. Dentro de 10 años tendrá el doble. ¿Cuántos años tiene el hijo?',
    opciones: ['8', '10', '12'],
    correcta: 1,
    explicacion: 'Si el hijo tiene x años: 3x + 10 = 2 × (x + 10), así que x = 10.',
  },
  {
    id: 9010,
    tema: 'mates',
    fuente: 'propias',
    enunciado: 'Un producto cuesta 121 € con un 21 % de IVA. ¿Cuánto cuesta sin IVA?',
    opciones: ['95,59 €', '100 €', '99,79 €'],
    correcta: 1,
    explicacion: 'Con IVA se paga el 121 % del precio: 121 ÷ 1,21 = 100 €.',
  },
];
