import { Component, Injector, afterNextRender, inject, signal } from '@angular/core';
import {
  LucideDices,
  LucideFileText,
  LucideMessagesSquare,
  LucideTriangleAlert,
  LucideUsers,
  LucideVideo,
} from '@lucide/angular';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../services/admin.service';
import { ErrorAuth } from '../../services/auth.service';
import {
  Alumno,
  ErroresAlumno,
  generarPassword,
  revisarCambiosAlumno,
} from '../../models/usuario';
import { GestorClases } from '../../componentes/gestor-clases/gestor-clases';
import { GestorDudas } from '../../componentes/gestor-dudas/gestor-dudas';
import { GestorApuntes } from '../../componentes/gestor-apuntes/gestor-apuntes';

export type PestanaAdmin = 'alumnos' | 'clases' | 'apuntes' | 'dudas';

@Component({
  selector: 'app-admin',
  imports: [
    FormsModule,
    GestorClases,
    GestorDudas,
    GestorApuntes,
    LucideUsers,
    LucideVideo,
    LucideFileText,
    LucideMessagesSquare,
    LucideTriangleAlert,
    LucideDices,
  ],
  templateUrl: './admin.html',
  styleUrls: ['../../componentes/gestor.css', './admin.css'],
})
export class Admin {
  private adminService = inject(AdminService);

  // Se abre por alumnos, que es lo que mas se usa
  pestana = signal<PestanaAdmin>('alumnos');

  cambiarPestana(pestana: PestanaAdmin) {
    this.pestana.set(pestana);
  }

  // Izquierda y derecha pasan de pestaña (y dan la vuelta); Inicio y Fin van a los extremos
  private readonly ordenPestanas: PestanaAdmin[] = ['alumnos', 'clases', 'apuntes', 'dudas'];

  moverPestana(evento: KeyboardEvent) {
    const actual = this.ordenPestanas.indexOf(this.pestana());
    const total = this.ordenPestanas.length;
    const destinos: Record<string, number> = {
      ArrowRight: (actual + 1) % total,
      ArrowLeft: (actual - 1 + total) % total,
      Home: 0,
      End: total - 1,
    };
    const destino = destinos[evento.key];
    if (destino === undefined) return;

    evento.preventDefault();
    const pestana = this.ordenPestanas[destino];
    this.cambiarPestana(pestana);
    this.enfocar(`pestana-${pestana}`);
  }

  alumnos = signal<Alumno[]>([]);
  cargando = signal(true);
  error = signal('');
  aviso = signal('');

  // datos del formulario de alta
  email = '';
  nombre = '';
  dni = '';
  password = '';
  creando = false;

  constructor() {
    this.cargar();
  }

  async cargar() {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.alumnos.set(await this.adminService.listarAlumnos());
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    } finally {
      this.cargando.set(false);
    }
  }

  generarPassword() {
    this.password = generarPassword();
  }

  async crear() {
    this.error.set('');
    this.aviso.set('');
    this.creando = true;

    try {
      const alumno = await this.adminService.crearAlumno(
        this.email,
        this.password,
        this.nombre,
        this.dni
      );
      // El aviso lleva la contraseña, que es lo que hay que mandarle al alumno
      this.aviso.set(`Cuenta creada para ${alumno.email} · contraseña: ${this.password}`);
      this.alumnos.update((lista) => [alumno, ...lista]);
      this.email = '';
      this.nombre = '';
      this.dni = '';
      this.password = '';
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    } finally {
      this.creando = false;
    }
  }

  // Edicion de una cuenta, en un formulario debajo de su fila. El nombre y el
  // DNI salen en la marca de agua de sus apuntes; la contraseña vacia no se toca.
  editando = signal<string | null>(null);
  edicion = { nombre: '', dni: '', password: '' };
  erroresEdicion = signal<ErroresAlumno>({});
  errorEdicion = signal('');
  guardandoEdicion = false;

  empezarEdicion(alumno: Alumno) {
    this.edicion = { nombre: alumno.nombre ?? '', dni: alumno.dni ?? '', password: '' };
    this.erroresEdicion.set({});
    this.errorEdicion.set('');
    this.editando.set(alumno._id);
    this.enfocar('editar-nombre');
  }

  cancelarEdicion() {
    const id = this.editando();
    this.editando.set(null);
    // el foco vuelve al boton que abrio el formulario
    this.enfocar(`editar-${id}`);
  }

  // Se enfoca cuando Angular ya lo ha pintado: con un setTimeout llegaba antes
  private injector = inject(Injector);
  private enfocar(id: string) {
    afterNextRender(() => document.getElementById(id)?.focus(), { injector: this.injector });
  }

  generarPasswordEdicion() {
    this.edicion.password = generarPassword();
  }

  async guardarEdicion(alumno: Alumno) {
    const { cambios, errores } = revisarCambiosAlumno(alumno, this.edicion);
    this.erroresEdicion.set(errores);
    this.errorEdicion.set('');

    const conError = (['nombre', 'dni', 'password'] as const).find((campo) => errores[campo]);
    if (conError) {
      this.enfocar(`editar-${conError}`);
      return;
    }
    if (!Object.keys(cambios).length) {
      this.errorEdicion.set('No has cambiado nada.');
      return;
    }

    this.error.set('');
    this.aviso.set('');
    this.guardandoEdicion = true;
    try {
      const actualizado = await this.adminService.editarAlumno(alumno._id, cambios);
      this.alumnos.update((lista) => lista.map((a) => (a._id === alumno._id ? actualizado : a)));
      // si cambia la contraseña va en el aviso, que es lo que hay que mandarle al alumno
      this.aviso.set(
        cambios.password
          ? `Datos de ${alumno.email} guardados · contraseña: ${cambios.password}`
          : `Datos de ${alumno.email} guardados`
      );
      this.cancelarEdicion();
    } catch (fallo) {
      this.errorEdicion.set((fallo as ErrorAuth).message);
    } finally {
      this.guardandoEdicion = false;
    }
  }

  async borrar(alumno: Alumno) {
    if (!confirm(`¿Seguro que quieres borrar la cuenta de ${alumno.email}?`)) return;

    this.error.set('');
    this.aviso.set('');
    try {
      const mensaje = await this.adminService.borrarAlumno(alumno._id);
      this.alumnos.update((lista) => lista.filter((a) => a._id !== alumno._id));
      this.aviso.set(mensaje);
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    }
  }

  fechaCorta(fecha: string): string {
    return new Date(fecha).toLocaleDateString('es-ES');
  }
}
