import { Component, computed, inject, signal } from '@angular/core';
import { LucideClock, LucidePlay } from '@lucide/angular';
import { ClasesService } from '../../services/clases.service';
import { ErrorAuth } from '../../services/auth.service';
import { Clase, agruparPorClase } from '../../models/clase';

/**
 * Las clases grabadas tal y como las ve el alumno: solo la lista y el enlace
 * al video. Crearlas y editarlas es cosa del panel de admin.
 */
@Component({
  selector: 'app-clases',
  imports: [LucideClock, LucidePlay],
  templateUrl: './clases.html',
  styleUrl: './clases.css',
})
export class Clases {
  private clasesService = inject(ClasesService);

  clases = signal<Clase[]>([]);
  cargando = signal(true);
  error = signal('');

  // Los videos vienen sueltos; el alumno los ve agrupados por clase
  agrupadas = computed(() => agruparPorClase(this.clases()));

  constructor() {
    this.cargar();
  }

  async cargar() {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.clases.set(await this.clasesService.listar());
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    } finally {
      this.cargando.set(false);
    }
  }
}
