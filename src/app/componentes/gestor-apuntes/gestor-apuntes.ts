import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideDynamicIcon, LucideLock } from '@lucide/angular';
import { ApuntesService } from '../../services/apuntes.service';
import { ErrorAuth } from '../../services/auth.service';
import { Apunte } from '../../models/apunte';
import { TEMAS_DUDA, buscarTema } from '../../models/duda';

/**
 * Subida y borrado de los apuntes en PDF.
 *
 * Vive en el panel de admin, en su pestaña. El PDF se guarda limpio: la marca
 * con el nombre y el DNI se le pone a cada alumno al descargarlo.
 */
@Component({
  selector: 'app-gestor-apuntes',
  imports: [FormsModule, LucideDynamicIcon, LucideLock],
  templateUrl: './gestor-apuntes.html',
  styleUrls: ['../gestor.css', './gestor-apuntes.css'],
})
export class GestorApuntes {
  private apuntesService = inject(ApuntesService);

  // Los mismos temas que las dudas, para no llevar dos listas
  temas = TEMAS_DUDA;
  buscarTema = buscarTema;

  apuntes = signal<Apunte[]>([]);
  cargando = signal(true);
  error = signal('');
  aviso = signal('');

  // Formulario de subida
  tema = 'convenio';
  titulo = '';
  descripcion = '';
  fichero = signal<File | null>(null);
  subiendo = signal(false);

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

  // El PDF que ha elegido en el selector de ficheros
  alElegirFichero(evento: Event) {
    const input = evento.target as HTMLInputElement;
    const elegido = input.files?.[0] ?? null;

    this.error.set('');
    this.aviso.set('');

    if (elegido && elegido.type !== 'application/pdf') {
      this.error.set('El fichero tiene que ser un PDF');
      this.fichero.set(null);
      input.value = '';
      return;
    }

    this.fichero.set(elegido);

    // Si aun no hay titulo, se propone el nombre del fichero sin el ".pdf"
    if (elegido && !this.titulo.trim()) {
      this.titulo = elegido.name.replace(/\.pdf$/i, '');
    }
  }

  // Pasa el PDF a base64, que es como viaja dentro del JSON
  private leerComoBase64(fichero: File): Promise<string> {
    return new Promise((resolver, rechazar) => {
      const lector = new FileReader();
      // El resultado viene como "data:application/pdf;base64,XXXX" y solo
      // queremos lo de despues de la coma
      lector.onload = () => resolver(String(lector.result).split(',')[1] ?? '');
      lector.onerror = () => rechazar(new Error('no hemos podido leer el fichero'));
      lector.readAsDataURL(fichero);
    });
  }

  async subir() {
    const elegido = this.fichero();
    if (!elegido) return;

    this.error.set('');
    this.aviso.set('');
    this.subiendo.set(true);

    try {
      const contenido = await this.leerComoBase64(elegido);
      const apunte = await this.apuntesService.subir({
        tema: this.tema,
        titulo: this.titulo,
        descripcion: this.descripcion,
        contenido,
      });

      this.apuntes.update((lista) => [apunte, ...lista]);
      this.aviso.set(`"${apunte.titulo}" subido`);
      this.limpiarFormulario();
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    } finally {
      this.subiendo.set(false);
    }
  }

  private limpiarFormulario() {
    this.titulo = '';
    this.descripcion = '';
    this.fichero.set(null);
    // El input de fichero no se vacia solo al cambiar la señal
    const input = document.getElementById('pdf') as HTMLInputElement | null;
    if (input) input.value = '';
  }

  // Se descarga el apunte ya marcado, para comprobar como le queda al alumno
  async descargar(apunte: Apunte) {
    this.error.set('');
    this.aviso.set('');
    try {
      await this.apuntesService.descargar(apunte);
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    }
  }

  async borrar(apunte: Apunte) {
    if (!confirm(`¿Seguro que quieres borrar "${apunte.titulo}"?`)) return;

    this.error.set('');
    this.aviso.set('');
    try {
      const mensaje = await this.apuntesService.borrar(apunte._id);
      this.apuntes.update((lista) => lista.filter((a) => a._id !== apunte._id));
      this.aviso.set(mensaje);
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    }
  }

  // Lo que ocupa el PDF, en megas con un decimal
  peso(bytes: number): string {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}
