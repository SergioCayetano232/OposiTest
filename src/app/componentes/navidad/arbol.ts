import { Component } from '@angular/core';

/**
 * Arbolito de Navidad en formas planas: tres pisos de ramas, una estrella y
 * bolitas que se encienden y se apagan. El tamaño y la posicion los pone
 * quien lo use.
 */
@Component({
  selector: 'app-arbol',
  template: `
    <svg viewBox="0 0 60 80" aria-hidden="true">
      <rect class="tronco" x="26" y="66" width="8" height="10" rx="2" />

      <!-- tres pisos, el de abajo el mas oscuro -->
      <path class="rama honda" d="M30 34 L54 68 Q55 70 52 70 L8 70 Q5 70 6 68 Z" />
      <path class="rama" d="M30 20 L48 48 Q49 50 46 50 L14 50 Q11 50 12 48 Z" />
      <path class="rama clara" d="M30 8 L42 30 Q43 32 40 32 L20 32 Q17 32 18 30 Z" />

      <!-- bolitas -->
      <circle class="luz" cx="25" cy="26" r="2" />
      <circle class="luz l2" cx="36" cy="43" r="2.3" />
      <circle class="luz l3" cx="21" cy="44" r="2" />
      <circle class="luz" cx="42" cy="63" r="2.4" />
      <circle class="luz l2" cx="16" cy="63" r="2.2" />
      <circle class="luz l3" cx="29" cy="60" r="2" />

      <!-- estrella -->
      <path
        class="estrella"
        d="M30 0.5 L32.4 5.6 L38 6.2 L33.8 10 L35 15.5 L30 12.7 L25 15.5 L26.2 10 L22 6.2 L27.6 5.6 Z"
      />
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
    .tronco {
      fill: var(--texto-tenue);
    }
    .rama {
      fill: var(--marca-boton);
    }
    .rama.honda {
      fill: var(--marca-hondo);
    }
    .rama.clara {
      fill: var(--marca);
    }
    .luz {
      fill: var(--festivo);
      animation: luz 2.2s ease-in-out infinite;
    }
    .l2 {
      fill: var(--acento);
      animation-delay: -0.7s;
    }
    .l3 {
      fill: #ffffff;
      animation-delay: -1.4s;
    }
    @keyframes luz {
      50% {
        opacity: 0.4;
      }
    }
    .estrella {
      fill: var(--acento);
      stroke: var(--acento-hondo);
      stroke-width: 1;
      stroke-linejoin: round;
      transform-box: fill-box;
      transform-origin: center;
      animation: estrella 3s ease-in-out infinite;
    }
    @keyframes estrella {
      50% {
        transform: scale(0.85) rotate(12deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .luz,
      .estrella {
        animation: none;
      }
    }
  `,
})
export class Arbol {}
