import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';

interface Chispa {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vida: number; // de 1 a 0
  radio: number;
  color: string;
  giro: number;
  redonda: boolean; // punto o papelito
}

// Los colores salen de las variables de la web, asi siguen al modo oscuro
const VARIABLES = ['--marca', '--acento', '--festivo'];
const MAXIMO = 36;
const SEPARACION = 16; // px que debe moverse el raton entre chispa y chispa
const DURACION = 750; // ms que vive cada chispa

/**
 * Estela de confeti que sigue al raton: puntos y papelitos con los colores de
 * la web. No recoge clics. Solo funciona con raton, no sale con "reducir
 * movimiento" y tampoco mientras se hace un test, para no distraer. Solo
 * dibuja cuando hay confeti en pantalla.
 */
@Component({
  selector: 'app-estela',
  template: `<canvas #lienzo aria-hidden="true"></canvas>`,
  styles: `
    canvas {
      position: fixed;
      inset: 0;
      z-index: 43;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
  `,
})
export class Estela implements AfterViewInit, OnDestroy {
  private lienzo = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');
  private zona = inject(NgZone);
  private router = inject(Router);

  private ctx: CanvasRenderingContext2D | null = null;
  private chispas: Chispa[] = [];
  private ultimoX = 0;
  private ultimoY = 0;
  private fotograma = 0;
  private anterior = 0;

  private colorAlAzar() {
    const variable = VARIABLES[Math.floor(Math.random() * VARIABLES.length)];
    return getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  }

  private alMover = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || this.router.url.startsWith('/test/')) return;
    if (Math.hypot(e.clientX - this.ultimoX, e.clientY - this.ultimoY) < SEPARACION) return;
    this.ultimoX = e.clientX;
    this.ultimoY = e.clientY;
    if (this.chispas.length >= MAXIMO) this.chispas.shift();
    this.chispas.push({
      x: e.clientX,
      y: e.clientY,
      vx: (Math.random() - 0.5) * 40,
      vy: 20 + Math.random() * 40,
      vida: 1,
      radio: 2.5 + Math.random() * 3,
      color: this.colorAlAzar(),
      giro: Math.random() * Math.PI,
      redonda: Math.random() < 0.5,
    });
    if (!this.fotograma) {
      this.anterior = performance.now();
      this.fotograma = requestAnimationFrame(this.dibujar);
    }
  };

  private ajustar = () => {
    const lienzo = this.lienzo().nativeElement;
    const escala = window.devicePixelRatio || 1;
    lienzo.width = window.innerWidth * escala;
    lienzo.height = window.innerHeight * escala;
    this.ctx?.setTransform(escala, 0, 0, escala, 0, 0);
  };

  private dibujar = (ahora: number) => {
    const ctx = this.ctx!;
    const dt = ahora - this.anterior;
    this.anterior = ahora;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    for (const c of this.chispas) {
      c.vida -= dt / DURACION;
      c.x += (c.vx * dt) / 1000;
      c.y += (c.vy * dt) / 1000;
      c.giro += dt / 220;
    }
    this.chispas = this.chispas.filter((c) => c.vida > 0);

    for (const c of this.chispas) {
      ctx.globalAlpha = c.vida;
      ctx.fillStyle = c.color;
      const r = c.radio * (0.5 + c.vida / 2);
      if (c.redonda) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        this.papelito(ctx, c.x, c.y, r, c.giro);
      }
    }
    ctx.globalAlpha = 1;

    this.fotograma = this.chispas.length ? requestAnimationFrame(this.dibujar) : 0;
  };

  // Un rectangulito alargado que da vueltas al caer
  private papelito(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, giro: number) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(giro);
    ctx.fillRect(-r * 1.4, -r * 0.5, r * 2.8, r);
    ctx.restore();
  }

  ngAfterViewInit() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    this.ctx = this.lienzo().nativeElement.getContext('2d');
    if (!this.ctx) return;
    this.ajustar();

    // fuera de Angular: mover el raton no debe repintar la pagina
    this.zona.runOutsideAngular(() => {
      window.addEventListener('pointermove', this.alMover, { passive: true });
      window.addEventListener('resize', this.ajustar);
    });
  }

  ngOnDestroy() {
    window.removeEventListener('pointermove', this.alMover);
    window.removeEventListener('resize', this.ajustar);
    cancelAnimationFrame(this.fotograma);
  }
}
