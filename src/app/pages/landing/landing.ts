import { Component, inject, signal } from '@angular/core';
import {
  LucideArrowRight,
  LucideFileText,
  LucideFolderGit2,
  LucideGift,
  LucideKeyRound,
  LucideLayers,
  LucideListChecks,
  LucideMessagesSquare,
  LucideMonitor,
  LucideServer,
  LucideVideo,
  LucideWrench,
} from '@lucide/angular';
import { Router, RouterLink } from '@angular/router';
import { AuthService, ErrorAuth } from '../../services/auth.service';
import { SincronizarService } from '../../services/sincronizar.service';
import { TemaService } from '../../services/tema.service';
import { NAVIDAD } from '../../config/navidad';
import { Arbol } from '../../componentes/navidad/arbol';

@Component({
  selector: 'app-landing',
  imports: [
    RouterLink,
    Arbol,
    LucideGift,
    LucideArrowRight,
    LucideListChecks,
    LucideFileText,
    LucideVideo,
    LucideMessagesSquare,
    LucideLayers,
    LucideWrench,
    LucideMonitor,
    LucideServer,
    LucideFolderGit2,
    LucideKeyRound,
  ],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
})
export class Landing {
  auth = inject(AuthService);
  private sincronizar = inject(SincronizarService);
  private router = inject(Router);
  private tema = inject(TemaService);
  navidad = NAVIDAD;

  repositorio = 'https://github.com/SergioCayetano232/OposiTest';

  // El tema se elige con el boton de la cabecera, no con el del sistema, asi que
  // un <picture> con media no valdria: elijo aqui la del tema y solo baja esa.
  captura(pantalla: string) {
    return `capturas/${pantalla}-${this.tema.tema()}.webp`;
  }

  // Que boton de prueba esta esperando respuesta
  entrando = signal<'alumno' | 'admin' | null>(null);
  error = signal('');

  async entrarDemo(rol: 'alumno' | 'admin') {
    this.error.set('');
    this.entrando.set(rol);

    try {
      await this.auth.entrarDemo(rol);
      // Nos traemos su progreso antes de enseñarle los tests, para que las
      // notas y los bloques ya salgan con sus datos aunque venga de otro movil
      await this.sincronizar.alEntrar();
      this.router.navigate(['/tests']);
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    } finally {
      this.entrando.set(null);
    }
  }
}
