import { AfterViewInit, Component, ElementRef, OnDestroy, computed, inject, signal } from '@angular/core';

// Separacion entre bombilla y bombilla, en px
const PASO = 56;

/**
 * Tira de luces que cuelga por debajo de la barra de la cabecera. El cable va
 * en curvas y en lo mas bajo de cada curva cuelga una luz que parpadea.
 * Mide su propio ancho, porque la barra no ocupa toda la pantalla.
 */
@Component({
  selector: 'app-guirnalda',
  template: `
    <svg class="cable" [attr.width]="ancho()" height="30" aria-hidden="true">
      <path [attr.d]="cable()" />
    </svg>
    @for (b of bombillas(); track b.i) {
      <span
        class="bombilla c{{ b.i % 4 }}"
        [style.left.px]="b.x"
        [style.animation-delay]="b.retraso"
      ></span>
    }
    <!-- dos calcetines colgados de los postes, uno a cada lado -->
    @for (c of calcetines(); track c.lado) {
      <span class="calcetin {{ c.lado }}" [style.left.px]="c.x" [style.animation-delay]="c.retraso">
        <svg viewBox="0 0 20 30" aria-hidden="true">
          <path class="cuerda" d="M10 0 V4" />
          <path
            class="tela"
            d="M4 8 H14 V17 L18 19 C20.5 20.5 19.5 26 15.5 26 H8.5 C5.5 26 4 24 4 21 Z"
          />
          <rect class="punio" x="2.5" y="3.5" width="13" height="6" rx="3" />
          <circle class="lunar" cx="9" cy="16" r="1.4" />
        </svg>
      </span>
    }
  `,
  styles: `
    :host {
      position: absolute;
      left: 28px;
      right: 28px;
      top: calc(100% - 2px);
      height: 46px;
      overflow: hidden;
      pointer-events: none;
    }
    .cable {
      position: absolute;
      top: -2px;
      left: 0;
    }
    .cable path {
      fill: none;
      stroke: var(--texto-tenue);
      stroke-width: 1.4;
      stroke-dasharray: 1 3.2;
      stroke-linecap: round;
    }

    /* luces planas: un circulo con un aro suave de su color */
    .bombilla {
      --color: var(--festivo);
      position: absolute;
      top: 11px;
      width: 9px;
      height: 9px;
      margin-left: -4.5px;
      border-radius: 50%;
      background: var(--color);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--color) 28%, transparent);
      animation: brillo 2.6s ease-in-out infinite;
    }
    .c0 { --color: var(--festivo); }
    .c1 { --color: var(--acento); }
    .c2 { --color: var(--marca); }
    .c3 { --color: #ffffff; }
    :host-context([data-tema='claro']) .c3 {
      box-shadow: 0 0 0 1.5px var(--borde-fuerte);
    }

    @keyframes brillo {
      50% {
        opacity: 0.35;
        scale: 0.8;
      }
    }

    .calcetin {
      position: absolute;
      top: 3px;
      width: 19px;
      margin-left: -9.5px;
      transform-origin: 50% 0;
      animation: columpio 3.6s ease-in-out infinite;
    }
    .calcetin svg {
      display: block;
      width: 100%;
      height: auto;
    }
    .cuerda {
      stroke: var(--texto-tenue);
      stroke-width: 1;
    }
    .tela {
      fill: var(--festivo);
    }
    .derecha .tela {
      fill: var(--marca);
    }
    .punio {
      fill: #ffffff;
    }
    .lunar {
      fill: var(--acento);
    }
    @keyframes columpio {
      0%,
      100% {
        rotate: 5deg;
      }
      50% {
        rotate: -5deg;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .calcetin,
      .bombilla {
        animation: none;
      }
    }
  `,
})
export class Guirnalda implements AfterViewInit, OnDestroy {
  private elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private observador?: ResizeObserver;

  ancho = signal(0);

  ngAfterViewInit() {
    this.observador = new ResizeObserver(([entrada]) => this.ancho.set(entrada.contentRect.width));
    this.observador.observe(this.elemento.nativeElement);
  }

  ngOnDestroy() {
    this.observador?.disconnect();
  }

  private tramos = computed(() => Math.ceil(this.ancho() / PASO) + 1);

  // Curvas del cable: de poste a poste, bajando por el medio
  cable = computed(() => {
    let d = 'M0 4';
    for (let i = 0; i < this.tramos(); i++) {
      d += ` Q${i * PASO + PASO / 2} 20 ${(i + 1) * PASO} 4`;
    }
    return d;
  });

  // Los calcetines cuelgan de un poste cerca de cada borde
  calcetines = computed(() => {
    const ultimoPoste = Math.floor(this.ancho() / PASO) - 1;
    return [
      { lado: 'izquierda', x: PASO, retraso: '0s' },
      { lado: 'derecha', x: ultimoPoste * PASO, retraso: '-1.8s' },
    ];
  });

  // Cada luz con su retraso, para que no parpadeen todas a la vez
  bombillas = computed(() =>
    Array.from({ length: this.tramos() }, (_, i) => ({
      i,
      x: i * PASO + PASO / 2,
      retraso: `${((i * 0.73) % 2.6).toFixed(2)}s`,
    }))
  );
}
