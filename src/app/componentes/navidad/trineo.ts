import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';

// Cuando sale el primero y cada cuanto vuelve a pasar
const PRIMERA_VEZ = Number(new URLSearchParams(location.search).get('trineo') ?? 4000);
const CADA = 45000;

/**
 * Papa Noel en su trineo con cuatro renos, cruzando la pantalla de izquierda
 * a derecha cada cierto tiempo y dejando detras un trazo de subrayador. Va en
 * formas planas con los colores de la web, y el reno de delante lleva la nariz
 * encendida. No recoge clics. Con "reducir movimiento" no sale, y solo aparece
 * en la portada, para no molestar mientras se estudia.
 */
@Component({
  selector: 'app-trineo',
  template: `
    @if (volando()) {
      <div class="vuelo" [style.top]="altura()" (animationend)="alTerminar($event)">
        <div class="balanceo">
          <span class="estela"></span>
          <svg viewBox="0 -6 300 62" aria-hidden="true">
            <!-- riendas -->
            <path class="riendas" d="M56 24 Q90 31 112 25 Q140 21 167 25 Q195 30 222 25 Q250 21 276 19" />

            <!-- el trineo con Papa Noel y el saco -->
            <circle class="saco" cx="16" cy="21" r="9" />
            <rect class="festivo" x="30" y="14" width="16" height="14" rx="6" />
            <circle class="cara" cx="38" cy="9" r="5" />
            <circle class="blanco" cx="38" cy="13" r="4" />
            <path class="festivo" d="M33 7 Q37 -3 46 3 L43 7 Z" />
            <circle class="blanco" cx="46.5" cy="3" r="2.2" />
            <path class="brazo" d="M44 20 L56 24" />
            <path class="caja" d="M6 26 H50 Q58 26 58 34 V36 Q58 44 50 44 H14 Q6 44 6 36 Z" />
            <path class="linea" d="M6 27 Q1 22 5 17 M16 44 V50 M44 44 V50 M2 50 H52 Q62 50 62 42" />

            <!-- los renos, cada uno con su trote -->
            @for (r of renos; track r.x) {
              <g [attr.transform]="'translate(' + r.x + ' ' + r.y + ')'">
                <g class="reno" [style.animation-delay]="r.retraso">
                  <rect class="tinta" x="6" y="14" width="30" height="11" rx="5.5" />
                  <path class="linea gruesa" d="M32 17 L40 9" />
                  <circle class="tinta" cx="42" cy="8" r="4.5" />
                  <circle class="tinta" cx="46" cy="9" r="2.6" />
                  <path class="linea" d="M11 24 L8 32 M16 24 L18 32 M28 24 L25 32 M33 24 L36 32 M6 16 L2 13" />
                  <path class="linea fina" d="M40 4 L37 -2 M38.5 1 L35 0 M43 4 L45 -2 M44 1 L47.5 0" />
                </g>
              </g>
            }

            <!-- la nariz del de delante -->
            <circle class="nariz" cx="284" cy="13" r="2.4" />
          </svg>
        </div>
      </div>
    }
  `,
  styles: `
    .vuelo {
      position: fixed;
      left: 0;
      z-index: 44;
      width: clamp(220px, 26vw, 360px);
      pointer-events: none;
      animation: cruzar 17s linear forwards;
    }
    /* sube un poco mientras cruza, como despegando */
    @keyframes cruzar {
      from {
        transform: translate(-110%, 40px) rotate(-3deg);
      }
      to {
        transform: translate(calc(100vw + 10%), -50px) rotate(-6deg);
      }
    }

    .balanceo {
      position: relative;
      animation: ola 3.4s ease-in-out infinite;
    }
    @keyframes ola {
      0%,
      100% {
        transform: translateY(0);
      }
      50% {
        transform: translateY(-14px);
      }
    }

    svg {
      display: block;
      width: 100%;
      height: auto;
      overflow: visible;
    }

    .tinta {
      fill: var(--texto);
    }
    .caja {
      fill: var(--marca);
    }
    .saco {
      fill: var(--acento);
    }
    .festivo {
      fill: var(--festivo);
    }
    .cara {
      fill: #f3cfb3;
    }
    .blanco {
      fill: #ffffff;
    }
    .linea,
    .brazo,
    .riendas {
      fill: none;
      stroke: var(--texto);
      stroke-width: 2.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .linea.gruesa {
      stroke-width: 5;
    }
    .linea.fina {
      stroke-width: 1.6;
    }
    .brazo {
      stroke: var(--festivo);
      stroke-width: 3.4;
    }
    .riendas {
      stroke: var(--marca);
      stroke-width: 1.2;
    }

    /* trote: cada reno sube y baja a su ritmo */
    .reno {
      transform-box: fill-box;
      transform-origin: center;
      animation: trote 0.9s ease-in-out infinite;
    }
    @keyframes trote {
      0%,
      100% {
        transform: translateY(0) rotate(0);
      }
      50% {
        transform: translateY(-2.5px) rotate(-4deg);
      }
    }

    .nariz {
      fill: var(--festivo);
      animation: nariz 1.2s ease-in-out infinite;
    }
    @keyframes nariz {
      50% {
        opacity: 0.4;
      }
    }

    /* el trazo de subrayador que va dejando detras */
    .estela {
      position: absolute;
      right: 86%;
      top: 66%;
      width: 75%;
      height: 11px;
      border-radius: 999px;
      background: var(--acento);
      transform: translateY(-50%) rotate(4deg);
      transform-origin: right center;
      -webkit-mask-image: linear-gradient(to right, transparent, #000 70%);
      mask-image: linear-gradient(to right, transparent, #000 70%);
      opacity: 0.85;
      animation: trazo 0.8s ease-in-out infinite;
    }
    @keyframes trazo {
      50% {
        transform: translateY(-50%) rotate(4deg) scaleX(0.9);
      }
    }
  `,
})
export class Trineo implements OnInit, OnDestroy {
  volando = signal(false);
  altura = signal('90px');

  renos = [
    { x: 70, y: 8, retraso: '0s' },
    { x: 125, y: 4, retraso: '-0.3s' },
    { x: 180, y: 8, retraso: '-0.6s' },
    { x: 235, y: 4, retraso: '-0.15s' },
  ];

  private router = inject(Router);
  private temporizador?: ReturnType<typeof setTimeout>;
  private navegacion?: Subscription;

  ngOnInit() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.programar(PRIMERA_VEZ);

    // si sale de la portada con el trineo cruzando, se quita en el acto
    this.navegacion = this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => {
        if (!this.enInicio() && this.volando()) {
          this.volando.set(false);
          this.programar(CADA);
        }
      });
  }

  ngOnDestroy() {
    clearTimeout(this.temporizador);
    this.navegacion?.unsubscribe();
  }

  // La portada es '/', quitando ?parametros y #anclas
  private enInicio() {
    return this.router.url.split(/[?#]/)[0] === '/';
  }

  // Solo cuenta el fin del cruce, no el de las animaciones de dentro
  alTerminar(evento: AnimationEvent) {
    if (evento.animationName.includes('cruzar')) {
      this.volando.set(false);
      this.programar(CADA);
    }
  }

  private programar(espera: number) {
    this.temporizador = setTimeout(() => {
      // fuera de la portada no sale: lo vuelve a intentar mas tarde
      if (!this.enInicio()) return this.programar(CADA);
      // cada vez a una altura distinta, siempre por la parte de arriba
      this.altura.set(`${Math.round(90 + Math.random() * window.innerHeight * 0.22)}px`);
      this.volando.set(true);
    }, espera);
  }
}
