import { Component } from '@angular/core';

/**
 * Gorro de Papa Noel en formas planas, para ponerlo encima del logo. Quien lo
 * use le da el tamaño, la posicion y la inclinacion desde su propio CSS.
 */
@Component({
  selector: 'app-gorro',
  template: `
    <svg viewBox="0 0 120 100" aria-hidden="true">
      <!-- la tela, con la punta caida hacia la derecha -->
      <path
        class="tela"
        d="M16 80 C20 50 40 22 70 16 C92 12 108 22 110 42 L104 54 C100 44 93 39 85 41 C93 53 98 66 100 80 Z"
      />
      <!-- el pliegue, un tono mas oscuro -->
      <path class="pliegue" d="M85 41 C93 53 98 66 100 80 L92 80 C90 65 88 53 85 41 Z" />
      <!-- borla -->
      <circle class="borla" cx="106" cy="55" r="11" />
      <!-- el ribete -->
      <rect class="ribete" x="6" y="70" width="106" height="22" rx="11" />
    </svg>
  `,
  styles: `
    :host {
      display: block;
      pointer-events: none;
    }
    svg {
      display: block;
      width: 100%;
      height: auto;
      overflow: visible;
    }
    .tela {
      fill: var(--festivo);
    }
    .pliegue {
      fill: #000;
      opacity: 0.14;
    }
    .borla {
      fill: var(--acento);
    }
    .ribete {
      fill: #ffffff;
      stroke: var(--borde-fuerte);
      stroke-width: 2;
    }
  `,
})
export class Gorro {}
