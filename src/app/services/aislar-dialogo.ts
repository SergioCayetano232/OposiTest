// Mientras un dialogo esta abierto, todo lo de fuera queda inerte: el tabulador
// no se escapa a la pagina de detras y nada de alli se puede pulsar.
// Devuelve la funcion que lo deja todo como estaba.
export function aislarDialogo(dialogo: HTMLElement): () => void {
  const tocados: HTMLElement[] = [];

  // Sube desde el dialogo hasta el body y deja inertes a los hermanos de cada nivel
  let actual: HTMLElement = dialogo;
  while (actual.parentElement && actual !== document.body) {
    for (const hermano of Array.from(actual.parentElement.children)) {
      // los que ya estaban inertes por otra cosa no se tocan, ni al poner ni al quitar
      if (hermano !== actual && hermano instanceof HTMLElement && !hermano.inert) {
        hermano.inert = true;
        tocados.push(hermano);
      }
    }
    actual = actual.parentElement;
  }

  return () => tocados.forEach((elemento) => (elemento.inert = false));
}
