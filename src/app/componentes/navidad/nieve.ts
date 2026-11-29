import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, inject, signal, viewChild } from '@angular/core';

// Un copo: posicion, tamaño, velocidad y su propio vaiven
interface Copo {
  x: number;
  y: number;
  r: number;
  vy: number;
  amplitud: number;
  frecuencia: number;
  fase: number;
  alfa: number;
  capa: number; // 0 lejos, 1 medio, 2 cerca: los de cerca son mas grandes y van mas rapido
}

const CLAVE = 'oposi-nieve';

/**
 * Nieve cayendo por encima de toda la web. Es un canvas fijo que no recoge
 * clics, asi que no estorba. Lleva un boton abajo a la izquierda para quitarla
 * (y se recuerda en este navegador). Si el sistema pide menos movimiento,
 * no nieva.
 */
@Component({
  selector: 'app-nieve',
  template: `
    <canvas #lienzo class="lienzo" [class.oculto]="!activa()" aria-hidden="true"></canvas>
    @if (!sinMovimiento) {
      <button
        class="interruptor"
        (click)="alternar()"
        [attr.aria-pressed]="activa()"
        [title]="activa() ? 'Quitar la nieve' : 'Que nieve'"
      >
        <span class="copo" [class.parado]="!activa()">❄</span>
        <span class="texto">{{ activa() ? 'Quitar nieve' : 'Que nieve' }}</span>
      </button>
    }
  `,
  styles: `
    .lienzo {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      pointer-events: none;
      z-index: 45;
      transition: opacity 0.6s ease;
    }
    .lienzo.oculto {
      opacity: 0;
    }
    .interruptor {
      position: fixed;
      left: 16px;
      bottom: 16px;
      z-index: 46;
      display: inline-flex;
      align-items: center;
      height: 42px;
      padding: 0 13px;
      border-radius: var(--radio-pastilla);
      border: 1px solid var(--borde);
      background: var(--superficie);
      color: var(--texto-suave);
      font-family: inherit;
      font-size: 0.82rem;
      font-weight: 600;
      cursor: pointer;
      box-shadow: var(--sombra);
      transition: background-color var(--transicion), color var(--transicion);
    }
    .interruptor:hover {
      background: var(--marca-suave);
      color: var(--marca);
    }
    .copo {
      font-size: 1.05rem;
      line-height: 1;
      color: var(--marca);
      display: inline-block;
      animation: girar 8s linear infinite;
    }
    .copo.parado {
      animation: none;
      opacity: 0.5;
    }
    /* el texto solo asoma al pasar el raton, para que el boton no moleste */
    .texto {
      max-width: 0;
      overflow: hidden;
      white-space: nowrap;
      transition: max-width 0.3s var(--curva), margin 0.3s var(--curva);
    }
    .interruptor:hover .texto,
    .interruptor:focus-visible .texto {
      max-width: 120px;
      margin-left: 8px;
    }
    @keyframes girar {
      to {
        rotate: 360deg;
      }
    }
  `,
})
export class Nieve implements AfterViewInit, OnDestroy {
  private lienzo = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');
  private zona = inject(NgZone);

  sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  activa = signal(!this.sinMovimiento && leerPreferencia());

  private ctx: CanvasRenderingContext2D | null = null;
  private copos: Copo[] = [];
  private sprite = document.createElement('canvas');
  private ancho = 0;
  private alto = 0;
  private animacion = 0;
  private ultimo = 0;
  private limpiar: (() => void)[] = [];

  ngAfterViewInit() {
    if (this.sinMovimiento) return;
    this.ctx = this.lienzo().nativeElement.getContext('2d');
    this.pintarSprite();
    this.medir();

    const alRedimensionar = () => this.medir();
    const alCambiarPestana = () => (document.hidden ? this.parar() : this.activa() && this.arrancar());
    window.addEventListener('resize', alRedimensionar);
    document.addEventListener('visibilitychange', alCambiarPestana);

    // al pasar de modo claro a oscuro, el copo cambia de color
    const observador = new MutationObserver(() => this.pintarSprite());
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });

    this.limpiar.push(
      () => window.removeEventListener('resize', alRedimensionar),
      () => document.removeEventListener('visibilitychange', alCambiarPestana),
      () => observador.disconnect()
    );

    if (this.activa()) this.arrancar();
  }

  ngOnDestroy() {
    this.parar();
    this.limpiar.forEach((f) => f());
  }

  alternar() {
    const nueva = !this.activa();
    this.activa.set(nueva);
    try {
      localStorage.setItem(CLAVE, nueva ? 'si' : 'no');
    } catch {}
    if (nueva) this.arrancar();
    else setTimeout(() => !this.activa() && this.parar(), 650); // que se desvanezca antes de parar
  }

  // Ajusta el canvas a la pantalla y reparte tantos copos como quepan
  private medir() {
    const canvas = this.lienzo().nativeElement;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.ancho = window.innerWidth;
    this.alto = window.innerHeight;
    canvas.width = this.ancho * dpr;
    canvas.height = this.alto * dpr;
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cuantos = Math.round(Math.min(170, Math.max(45, (this.ancho * this.alto) / 8500)));
    while (this.copos.length < cuantos) this.copos.push(this.nuevoCopo(true));
    this.copos.length = cuantos;
  }

  private nuevoCopo(enCualquierAltura: boolean): Copo {
    // la mayoria lejos y pequeños; pocos cerca y grandes: da profundidad
    const azar = Math.random();
    const capa = azar < 0.55 ? 0 : azar < 0.88 ? 1 : 2;
    const r = [0.9, 1.8, 3][capa] + Math.random() * [0.8, 1.1, 1.6][capa];
    return {
      x: Math.random() * this.ancho,
      y: enCualquierAltura ? Math.random() * this.alto : -10 - Math.random() * 40,
      r,
      vy: 18 + r * 11 + Math.random() * 10, // px por segundo
      amplitud: 8 + Math.random() * 22,
      frecuencia: 0.4 + Math.random() * 0.9,
      fase: Math.random() * Math.PI * 2,
      alfa: [0.45, 0.7, 0.9][capa] + Math.random() * 0.1,
      capa,
    };
  }

  // Un copo dibujado una vez y luego copiado: mucho mas ligero que pintarlo
  // en cada fotograma. Son puntos planos, como el punteado del fondo.
  private pintarSprite() {
    const t = 64;
    this.sprite.width = t;
    this.sprite.height = t;
    const c = this.sprite.getContext('2d')!;
    c.clearRect(0, 0, t, t);
    const oscuro = document.documentElement.dataset['tema'] === 'oscuro';

    c.beginPath();
    c.arc(t / 2, t / 2, t / 2 - 6, 0, Math.PI * 2);
    if (oscuro) {
      c.fillStyle = 'rgba(229, 238, 235, 0.95)';
      c.fill();
    } else {
      // sobre el papel claro el blanco solo no se ve: lleva un borde de tinta
      c.fillStyle = '#ffffff';
      c.fill();
      c.lineWidth = 8;
      c.strokeStyle = 'rgba(11, 110, 99, 0.4)';
      c.stroke();
    }
  }

  private arrancar() {
    if (this.animacion || !this.ctx) return;
    this.ultimo = performance.now();
    this.zona.runOutsideAngular(() => {
      const paso = (ahora: number) => {
        this.dibujar(ahora);
        this.animacion = requestAnimationFrame(paso);
      };
      this.animacion = requestAnimationFrame(paso);
    });
  }

  private parar() {
    cancelAnimationFrame(this.animacion);
    this.animacion = 0;
  }

  private dibujar(ahora: number) {
    const ctx = this.ctx!;
    const dt = Math.min((ahora - this.ultimo) / 1000, 0.05); // si la pestaña se atasca, que no salten
    this.ultimo = ahora;
    const s = ahora / 1000;

    // viento suave que va y viene, con alguna racha
    const viento = Math.sin(s * 0.23) * 14 + Math.sin(s * 0.71 + 1.3) * 6;

    ctx.clearRect(0, 0, this.ancho, this.alto);
    for (let i = 0; i < this.copos.length; i++) {
      const c = this.copos[i];
      c.y += c.vy * dt;
      c.x += (viento * (0.5 + c.capa * 0.5) + Math.cos(s * c.frecuencia + c.fase) * c.amplitud * 0.6) * dt;

      if (c.y - c.r > this.alto) this.copos[i] = this.nuevoCopo(false);
      else if (c.x < -20) c.x = this.ancho + 10;
      else if (c.x > this.ancho + 20) c.x = -10;

      const d = c.r * 2.4;
      ctx.globalAlpha = c.alfa;
      ctx.drawImage(this.sprite, c.x - d / 2, c.y - d / 2, d, d);
    }
    ctx.globalAlpha = 1;
  }
}

function leerPreferencia(): boolean {
  try {
    return localStorage.getItem(CLAVE) !== 'no';
  } catch {
    return true;
  }
}
