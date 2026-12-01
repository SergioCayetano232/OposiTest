import { Component, computed, inject, signal } from '@angular/core';
import { LucideDownload, LucideDynamicIcon, LucideIcon, LucideLock } from '@lucide/angular';
import { ApuntesService } from '../../services/apuntes.service';
import { ErrorAuth } from '../../services/auth.service';
import { Apunte } from '../../models/apunte';
import { TEMAS_DUDA, buscarTema } from '../../models/duda';

// Los apuntes de un temario, para pintarlos juntos
interface GrupoApuntes {
  tema: string;
  nombre: string;
  icono: LucideIcon;
  apuntes: Apunte[];
}

/**
 * Los apuntes en PDF tal y como los ve el alumno.
 *
 * Al descargar, el PDF sale marcado con su nombre y su DNI. De eso se encarga
 * el servidor: aqui solo se pide y se guarda.
 */
@Component({
  selector: 'app-apuntes',
  imports: [LucideDynamicIcon, LucideLock, LucideDownload],
  templateUrl: './apuntes.html',
  styleUrl: './apuntes.css',
})
export class Apuntes {
  private apuntesService = inject(ApuntesService);

  apuntes = signal<Apunte[]>([]);
  cargando = signal(true);
  error = signal('');

  // El apunte que se esta bajando ahora, para poner el boton en "Preparando"
  bajando = signal<string | null>(null);

  // Agrupados por temario, en el orden de la lista de temas
  agrupados = computed<GrupoApuntes[]>(() =>
    TEMAS_DUDA.map((tema) => ({
      tema: tema.id,
      nombre: tema.nombre,
      icono: tema.icono,
      apuntes: this.apuntes().filter((a) => a.tema === tema.id),
    })).filter((grupo) => grupo.apuntes.length > 0)
  );

  buscarTema = buscarTema;

  constructor() {
    this.cargar();
  }

  async cargar() {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.apuntes.set(await this.apuntesService.listar());
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    } finally {
      this.cargando.set(false);
    }
  }

  // Marcar el PDF lleva su rato, asi que se avisa mientras tanto
  async descargar(apunte: Apunte) {
    this.error.set('');
    this.bajando.set(apunte._id);
    try {
      await this.apuntesService.descargar(apunte);
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    } finally {
      this.bajando.set(null);
    }
  }
}
