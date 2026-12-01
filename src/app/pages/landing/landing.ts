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
import { NAVIDAD } from '../../config/navidad';
import { Gorro } from '../../componentes/navidad/gorro';
import { Arbol } from '../../componentes/navidad/arbol';

@Component({
  selector: 'app-landing',
  imports: [
    RouterLink,
    Gorro,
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
  navidad = NAVIDAD;

  repositorio = 'https://github.com/SergioCayetano232/OposiTest';

  // Las filas de la hoja de examen del dibujo: que respuesta lleva marcada cada una
  filas = [
    { n: 1, marcada: 1 },
    { n: 2, marcada: 0 },
    { n: 3, marcada: 2 },
    { n: 4, marcada: -1 },
    { n: 5, marcada: 1 },
  ];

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
