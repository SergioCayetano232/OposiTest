import {
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';
import {
  LucideChevronDown,
  LucideFileText,
  LucideLayers,
  LucideMenu,
  LucideMoon,
  LucideSun,
  LucideVideo,
  LucideX,
} from '@lucide/angular';
import { TemaService } from '../../services/tema.service';
import { AuthService } from '../../services/auth.service';
import { SincronizarService } from '../../services/sincronizar.service';
import { NAVIDAD } from '../../config/navidad';
import { Guirnalda } from '../navidad/guirnalda';
import { Gorro } from '../navidad/gorro';

@Component({
  selector: 'app-cabecera',
  imports: [
    RouterLink,
    RouterLinkActive,
    Guirnalda,
    Gorro,
    LucideChevronDown,
    LucideVideo,
    LucideFileText,
    LucideLayers,
    LucideMoon,
    LucideSun,
    LucideMenu,
    LucideX,
  ],
  templateUrl: './cabecera.html',
  styleUrl: './cabecera.css',
})
export class Cabecera {
  tema = inject(TemaService);
  auth = inject(AuthService);
  private sincronizar = inject(SincronizarService);
  private router = inject(Router);
  navidad = NAVIDAD;

  // routerLinkActive no sirve aqui: "Material" no tiene ruta propia, y dentro
  // de un test la ruta es /test/..., no /tests
  private ruta = toSignal(
    this.router.events.pipe(
      filter((evento) => evento instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  enMaterial = computed(() => /^\/(clases|apuntes|flashcards-grupales)\b/.test(this.ruta()));
  enTests = computed(() => /^\/tests?(\/|\?|$)/.test(this.ruta()));

  menuAbierto = signal(false);

  // El aviso de la chapa "demo". En 'auto' sale al pasar el raton o al llegar
  // con el teclado; tocarla lo deja abierto o cerrado, y Escape lo cierra.
  avisoDemo = signal<'auto' | 'abierto' | 'cerrado'>('auto');

  alternarAvisoDemo() {
    this.avisoDemo.update((estado) => (estado === 'abierto' ? 'cerrado' : 'abierto'));
  }

  // El de "Material", que agrupa las clases, los apuntes y las flashcards
  materialAbierto = signal(false);
  private conSubmenu = viewChild<ElementRef<HTMLElement>>('conSubmenu');
  private botonMaterial = viewChild<ElementRef<HTMLButtonElement>>('botonMaterial');

  @HostListener('document:click', ['$event'])
  alPulsarFuera(evento: MouseEvent) {
    if (!this.materialAbierto()) return;
    if (!this.conSubmenu()?.nativeElement.contains(evento.target as Node)) {
      this.materialAbierto.set(false);
    }
  }

  // Con Escape el foco vuelve a "Material", para no perderse por la pagina
  @HostListener('document:keydown.escape')
  alPulsarEscape() {
    if (!this.materialAbierto()) return;
    this.materialAbierto.set(false);
    this.botonMaterial()?.nativeElement.focus();
  }

  alternarMenu() {
    this.menuAbierto.update((abierto) => !abierto);
  }

  alternarMaterial() {
    this.materialAbierto.update((abierto) => !abierto);
  }

  cerrarMenu() {
    this.menuAbierto.set(false);
    this.materialAbierto.set(false);
  }

  salir() {
    this.sincronizar.salir();
    this.cerrarMenu();
    this.router.navigate(['/']);
  }
}
