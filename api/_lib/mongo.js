// Conexion a Mongo pensada para funciones serverless.
//
// Cada funcion puede arrancar en una maquina nueva, pero Vercel reutiliza la
// misma durante un rato. Guardamos la conexion en una variable global para
// aprovecharla en las siguientes llamadas y no reconectar cada vez, que es
// justo lo que hacia lento el arranque.
const mongoose = require('mongoose');

// global sobrevive entre invocaciones que caen en la misma maquina
let cache = global._conexionMongo;

if (!cache) {
  cache = global._conexionMongo = { conexion: null, promesa: null };
}

module.exports = async function conectarMongo() {
  // Ya conectados: no hay nada que hacer
  if (cache.conexion) return cache.conexion;

  // Si otra llamada ya esta conectando, esperamos a la suya en vez de abrir otra
  if (!cache.promesa) {
    if (!process.env.URL_MONGODB) {
      throw new Error('falta la variable URL_MONGODB');
    }

    cache.promesa = mongoose
      .connect(process.env.URL_MONGODB, {
        // Sin buffering: si no hay conexion, que falle rapido y no se quede colgado
        bufferCommands: false,
      })
      .then((m) => m.connection);
  }

  try {
    cache.conexion = await cache.promesa;
  } catch (error) {
    // Si falla, limpiamos para que el siguiente intento lo vuelva a probar
    cache.promesa = null;
    throw error;
  }

  return cache.conexion;
};
