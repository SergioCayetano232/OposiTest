// Configuracion de produccion. La API son funciones serverless del propio
// Vercel, en el mismo dominio que la web: por eso la ruta es relativa y no
// hay problemas de CORS.
export const environment = {
  produccion: true,
  urlApi: '/api',
};
