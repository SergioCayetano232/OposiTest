import { Component } from '@angular/core';

/**
 * Muñeco de nieve en formas planas que saluda con un brazo y parpadea. El
 * tamaño y la posicion los pone quien lo use.
 */
@Component({
  selector: 'app-muneco',
  template: `
    <svg viewBox="0 0 60 80" aria-hidden="true">
      <!-- brazos -->
      <g class="brazos">
        <path d="M19 37 L7 31 M11 33 L7 36" />
        <path class="brazo" d="M41 37 L53 27 M49 30 L54 32" />
      </g>

      <!-- cuerpo -->
      <g class="nieve">
        <circle cx="30" cy="62" r="16" />
        <circle cx="30" cy="38" r="12" />
        <circle cx="30" cy="20" r="9" />
      </g>

      <!-- botones -->
      <g class="tinta">
        <circle cx="30" cy="40" r="1.4" />
        <circle cx="30" cy="46" r="1.4" />
        <circle cx="30" cy="56" r="1.6" />
        <circle cx="30" cy="65" r="1.6" />
      </g>

      <!-- bufanda, con su raya -->
      <rect class="bufanda" x="21" y="27" width="18" height="4.5" rx="2.2" />
      <rect class="bufanda" x="33" y="29" width="5" height="11" rx="1.2" />
      <rect class="raya" x="33" y="34" width="5" height="2" />

      <!-- cara -->
      <g class="ojos tinta">
        <circle cx="26.5" cy="18" r="1.3" />
        <circle cx="33.5" cy="18" r="1.3" />
      </g>
      <path class="nariz" d="M30 20.5 L40 22.5 L30 23.6 Z" />

      <!-- sombrero -->
      <g class="tinta">
        <rect x="19" y="10.5" width="22" height="3" rx="1.5" />
        <rect x="23" y="0" width="14" height="11.5" rx="2" />
      </g>
      <rect class="cinta" x="23" y="7.5" width="14" height="3" />
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }
    svg {
      display: block;
      width: 100%;
      overflow: visible;
    }
    .nieve {
      fill: var(--nieve);
      stroke: var(--borde-fuerte);
      stroke-width: 1.2;
    }
    .tinta {
      fill: var(--texto);
    }
    .brazos {
      fill: none;
      stroke: var(--texto-tenue);
      stroke-width: 2;
      stroke-linecap: round;
    }
    .bufanda {
      fill: var(--festivo);
    }
    .raya {
      fill: #ffffff;
      opacity: 0.8;
    }
    .nariz {
      fill: var(--festivo);
    }
    .cinta {
      fill: var(--acento);
    }
    .brazo {
      transform-origin: 41px 37px;
      animation: saludar 4s ease-in-out infinite;
    }
    @keyframes saludar {
      0%,
      55%,
      100% {
        transform: rotate(0);
      }
      65%,
      85% {
        transform: rotate(-18deg);
      }
      75% {
        transform: rotate(14deg);
      }
    }
    .ojos {
      transform-origin: 30px 18px;
      animation: parpadeo 5s linear infinite;
    }
    @keyframes parpadeo {
      0%,
      94%,
      100% {
        transform: scaleY(1);
      }
      97% {
        transform: scaleY(0.1);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .brazo,
      .ojos {
        animation: none;
      }
    }
  `,
})
export class Muneco {}
