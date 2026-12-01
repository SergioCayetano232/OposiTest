import { aislarDialogo } from './aislar-dialogo';

describe('aislarDialogo', () => {
  let raiz: HTMLElement;

  beforeEach(() => {
    raiz = document.createElement('div');
    raiz.innerHTML = `
      <header id="cabecera"><button>menu</button></header>
      <main>
        <section id="pagina"><button>detras</button></section>
        <div id="fondo"><div id="dialogo"><button>cerrar</button></div></div>
      </main>
      <footer id="pie" inert></footer>`;
    document.body.appendChild(raiz);
  });

  afterEach(() => raiz.remove());

  const porId = (id: string) => raiz.querySelector<HTMLElement>(`#${id}`)!;

  it('deja inerte todo lo de fuera del dialogo', () => {
    aislarDialogo(porId('fondo'));
    expect(porId('pagina').inert).toBeTrue();
    expect(porId('cabecera').inert).toBeTrue();
    expect(porId('fondo').inert).toBeFalse();
    expect(porId('dialogo').inert).toBeFalse();
  });

  it('al liberar lo deja como estaba', () => {
    const liberar = aislarDialogo(porId('fondo'));
    liberar();
    expect(porId('pagina').inert).toBeFalse();
    expect(porId('cabecera').inert).toBeFalse();
  });

  it('no toca lo que ya estaba inerte por otra cosa', () => {
    const liberar = aislarDialogo(porId('fondo'));
    liberar();
    expect(porId('pie').inert).toBeTrue();
  });
});
