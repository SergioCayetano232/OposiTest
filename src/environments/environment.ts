// Configuracion de desarrollo.
// El login va siempre contra la base de datos, tambien en local: hay que
// levantarlo con "vercel dev" (no con "ng serve" a secas, que no sirve las
// funciones de api/) y tener el .env con URL_MONGODB y FIRMA_JWT_SERVER.
// Con "vercel dev" las funciones se sirven en el mismo puerto que el Angular,
// asi que basta con la ruta relativa /api.
export const environment = {
  produccion: false,
  urlApi: '/api',
};
