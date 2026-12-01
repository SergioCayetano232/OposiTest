import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideDynamicIcon } from '@lucide/angular';
import { DudasService } from '../../services/dudas.service';
import { ErrorAuth } from '../../services/auth.service';
import { Duda, TEMAS_DUDA, buscarTema } from '../../models/duda';

/**
 * Alta, edicion y borrado de las dudas comunes.
 *
 * Vive en el panel de admin, en su pestaña. La pantalla que ven los alumnos
 * (/dudas) es otra: solo las lee, agrupadas por tema.
 */
@Component({
  selector: 'app-gestor-dudas',
  imports: [FormsModule, LucideDynamicIcon],
  templateUrl: './gestor-dudas.html',
  styleUrls: ['../gestor.css', './gestor-dudas.css'],
})
export class GestorDudas {
  private dudasService = inject(DudasService);

  temas = TEMAS_DUDA;
  buscarTema = buscarTema;

  dudas = signal<Duda[]>([]);
  cargando = signal(true);
  error = signal('');
  aviso = signal('');

  // Si "editando" tiene id, se esta modificando una duda que ya existe
  editando = signal<string | null>(null);
  tema = 'general';
  asunto = '';
  respuesta = '';
  guardando = false;

  constructor() {
    this.cargar();
  }

  async cargar() {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.dudas.set(await this.dudasService.listar());
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    } finally {
      this.cargando.set(false);
    }
  }

  private limpiarFormulario() {
    this.editando.set(null);
    this.tema = 'general';
    this.asunto = '';
    this.respuesta = '';
  }

  cancelar() {
    this.limpiarFormulario();
    this.error.set('');
    this.aviso.set('');
  }

  empezarEdicion(duda: Duda) {
    this.editando.set(duda._id);
    this.tema = duda.tema;
    this.asunto = duda.asunto;
    this.respuesta = duda.respuesta;
    this.error.set('');
    this.aviso.set('');
    // Que el profesor vea el formulario aunque estuviera abajo del todo
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async guardar() {
    this.error.set('');
    this.aviso.set('');
    this.guardando = true;

    const datos = { tema: this.tema, asunto: this.asunto, respuesta: this.respuesta };

    try {
      const id = this.editando();

      if (id) {
        const duda = await this.dudasService.editar(id, datos);
        this.dudas.update((lista) => lista.map((d) => (d._id === id ? duda : d)));
        this.aviso.set('Duda guardada');
      } else {
        const duda = await this.dudasService.crear(datos);
        // Las nuevas arriba, igual que las devuelve el servidor
        this.dudas.update((lista) => [duda, ...lista]);
        this.aviso.set('Duda publicada');
      }

      this.limpiarFormulario();
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    } finally {
      this.guardando = false;
    }
  }

  async borrar(duda: Duda) {
    if (!confirm(`¿Seguro que quieres borrar la duda "${duda.asunto}"?`)) return;

    this.error.set('');
    this.aviso.set('');

    try {
      const mensaje = await this.dudasService.borrar(duda._id);
      this.dudas.update((lista) => lista.filter((d) => d._id !== duda._id));
      if (this.editando() === duda._id) this.limpiarFormulario();
      this.aviso.set(mensaje);
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    }
  }
}
