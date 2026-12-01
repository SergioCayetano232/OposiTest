import { Component, inject, signal } from '@angular/core';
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
import { Alumno } from '../../models/usuario';
import { GestorClases } from '../../componentes/gestor-clases/gestor-clases';
import { GestorDudas } from '../../componentes/gestor-dudas/gestor-dudas';
import { GestorApuntes } from '../../componentes/gestor-apuntes/gestor-apuntes';

// Las pestañas del panel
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

  // Contraseña facil de leer y dictar, con letras y numeros. Sin la l ni la o,
  // ni el 0 ni el 1, que se confunden entre si.
  generarPassword() {
    const letras = 'abcdefghijkmnpqrstuvwxyz';
    const numeros = '23456789';
    let clave = '';
    for (let i = 0; i < 6; i++) {
      clave += letras[Math.floor(Math.random() * letras.length)];
    }
    for (let i = 0; i < 3; i++) {
      clave += numeros[Math.floor(Math.random() * numeros.length)];
    }
    this.password = clave;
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

  async cambiarPassword(alumno: Alumno) {
    const nueva = prompt(`Nueva contraseña para ${alumno.email}:`);
    if (!nueva) return;

    this.error.set('');
    this.aviso.set('');
    try {
      await this.adminService.cambiarPassword(alumno._id, nueva);
      this.aviso.set(`Contraseña de ${alumno.email} cambiada a: ${nueva}`);
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    }
  }

  // Para poner o corregir el nombre. Es el que sale en la marca de agua de
  // sus apuntes, asi que conviene que este completo.
  async cambiarNombre(alumno: Alumno) {
    const nuevo = prompt(`Nombre y apellidos de ${alumno.email}:`, alumno.nombre ?? '');
    if (nuevo === null) return;

    this.error.set('');
    this.aviso.set('');
    try {
      const actualizado = await this.adminService.cambiarNombre(alumno._id, nuevo);
      this.alumnos.update((lista) =>
        lista.map((a) => (a._id === alumno._id ? actualizado : a))
      );
      this.aviso.set(`Nombre de ${alumno.email} guardado`);
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    }
  }

  // Para ponerle el DNI a los alumnos que se dieron de alta antes de que
  // existiera este campo. Solo cambia el DNI, lo demas se queda igual.
  async cambiarDni(alumno: Alumno) {
    const nuevo = prompt(`DNI tapado de ${alumno.email} (***12345X):`, alumno.dni ?? '');
    if (nuevo === null) return;

    this.error.set('');
    this.aviso.set('');
    try {
      const actualizado = await this.adminService.cambiarDni(alumno._id, nuevo);
      this.alumnos.update((lista) =>
        lista.map((a) => (a._id === alumno._id ? actualizado : a))
      );
      this.aviso.set(`DNI de ${alumno.email} guardado`);
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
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

  // fecha corta para la tabla
  fechaCorta(fecha: string): string {
    return new Date(fecha).toLocaleDateString('es-ES');
  }
}
