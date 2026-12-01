import { Component, inject, signal } from '@angular/core';
import { LucideClock, LucidePlay } from '@lucide/angular';
import { FormsModule } from '@angular/forms';
import { ClasesService } from '../../services/clases.service';
import { ErrorAuth } from '../../services/auth.service';
import { Clase } from '../../models/clase';

/**
 * Alta, edicion y borrado de las clases grabadas.
 *
 * Vive en el panel de admin, en su pestaña. La pantalla que ven los alumnos
 * (/clases) es otra: solo lista los videos, sin formulario.
 */
@Component({
  selector: 'app-gestor-clases',
  imports: [FormsModule, LucideClock, LucidePlay],
  templateUrl: './gestor-clases.html',
  styleUrls: ['../gestor.css', './gestor-clases.css'],
})
export class GestorClases {
  private clasesService = inject(ClasesService);

  clases = signal<Clase[]>([]);
  cargando = signal(true);
  error = signal('');
  aviso = signal('');

  // Formulario de alta y edicion. Si "editando" tiene id, se esta editando
  // una clase que ya existe; si es null, se esta creando una nueva.
  editando = signal<string | null>(null);
  numero: number | null = null;
  parte: number | null = null;
  titulo = '';
  url = '';
  descripcion = '';
  fecha = '';
  duracion = '';
  guardando = false;

  constructor() {
    this.cargar();
  }

  async cargar() {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.clases.set(await this.clasesService.listar());
      // El numero y la parte se sugieren solos: el siguiente hueco libre
      if (!this.editando()) {
        this.numero = this.siguienteNumero();
        this.parte = this.siguienteParte(this.numero);
      }
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    } finally {
      this.cargando.set(false);
    }
  }

  // Primero por clase y, dentro de cada clase, por parte
  private porNumeroYParte(a: Clase, b: Clase): number {
    return a.numero - b.numero || a.parte - b.parte;
  }

  // Lo que se ve en el circulo: "3.2" si la clase tiene varios videos, "3" si no
  etiquetaNumero(clase: Clase): string {
    return this.partesDe(clase.numero) > 1 ? `${clase.numero}.${clase.parte}` : `${clase.numero}`;
  }

  // El nombre que sale en los avisos. Solo se dice la parte si hay mas de una
  private nombrar(clase: Clase, accion: string): string {
    const nombre =
      this.partesDe(clase.numero) > 1
        ? `Clase ${clase.numero} · parte ${clase.parte}`
        : `Clase ${clase.numero}`;
    return `${nombre} ${accion}`;
  }

  // El siguiente numero de clase que toca (1 si no hay ninguna)
  private siguienteNumero(): number {
    const numeros = this.clases().map((c) => c.numero);
    return numeros.length ? Math.max(...numeros) + 1 : 1;
  }

  // La siguiente parte libre de una clase. Si la clase es nueva, la 1
  private siguienteParte(numero: number | null): number {
    if (!numero) return 1;
    const partes = this.clases()
      .filter((c) => c.numero === numero)
      .map((c) => c.parte);
    return partes.length ? Math.max(...partes) + 1 : 1;
  }

  // Cuantos videos tiene ya una clase
  partesDe(numero: number | null): number {
    if (!numero) return 0;
    return this.clases().filter((c) => c.numero === numero).length;
  }

  // Al escribir otro numero de clase, se sugiere la parte que le toca.
  // Editando no: ahi la parte es la del video y no se toca sola.
  alCambiarNumero() {
    if (this.editando()) return;
    this.parte = this.siguienteParte(this.numero);
  }

  // Vacia el formulario. Si se le pasa "seguirEnClase" se queda en esa clase
  // en vez de saltar a la siguiente, para poder subir otra parte suya.
  private limpiarFormulario(seguirEnClase?: number) {
    this.editando.set(null);
    this.numero = seguirEnClase ?? this.siguienteNumero();
    this.parte = this.siguienteParte(this.numero);
    this.titulo = '';
    this.url = '';
    this.descripcion = '';
    this.fecha = '';
    this.duracion = '';
  }

  cancelar() {
    this.limpiarFormulario();
    this.error.set('');
    this.aviso.set('');
  }

  // Carga una clase en el formulario para modificarla
  empezarEdicion(clase: Clase) {
    this.editando.set(clase._id);
    this.numero = clase.numero;
    this.parte = clase.parte;
    this.titulo = clase.titulo;
    this.url = clase.url;
    this.descripcion = clase.descripcion ?? '';
    this.fecha = clase.fecha ?? '';
    this.duracion = clase.duracion ?? '';
    this.error.set('');
    this.aviso.set('');
    // Que el profesor vea el formulario aunque estuviera abajo del todo
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async guardar() {
    this.error.set('');
    this.aviso.set('');
    this.guardando = true;

    const datos = {
      numero: this.numero ?? 0,
      parte: this.parte ?? 1,
      titulo: this.titulo,
      url: this.url,
      descripcion: this.descripcion,
      fecha: this.fecha,
      duracion: this.duracion,
    };

    try {
      const id = this.editando();

      if (id) {
        const clase = await this.clasesService.editar(id, datos);
        // Cambiamos el video y reordenamos, por si le cambio la clase o la parte
        this.clases.update((lista) =>
          lista.map((c) => (c._id === id ? clase : c)).sort(this.porNumeroYParte)
        );
        this.aviso.set(this.nombrar(clase, 'guardada'));
        this.limpiarFormulario();
      } else {
        const clase = await this.clasesService.crear(datos);
        this.clases.update((lista) => [...lista, clase].sort(this.porNumeroYParte));
        this.aviso.set(this.nombrar(clase, 'creada'));
        // Nos quedamos en esta clase, que lo normal es subir otra parte suya
        this.limpiarFormulario(clase.numero);
      }
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    } finally {
      this.guardando = false;
    }
  }

  async borrar(clase: Clase) {
    // Nombrando la parte queda claro que se borra un video y no la clase entera
    const que =
      this.partesDe(clase.numero) > 1
        ? `la parte ${clase.parte} de la clase ${clase.numero}`
        : `la clase ${clase.numero}`;

    if (!confirm(`¿Seguro que quieres borrar ${que}: ${clase.titulo}?`)) return;

    this.error.set('');
    this.aviso.set('');

    try {
      const mensaje = await this.clasesService.borrar(clase._id);
      this.clases.update((lista) => lista.filter((c) => c._id !== clase._id));
      // Si estaba editandola justo, dejamos el formulario limpio
      if (this.editando() === clase._id) this.limpiarFormulario();
      this.aviso.set(mensaje);
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    }
  }
}
