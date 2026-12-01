import { Routes } from '@angular/router';
import { Landing } from './pages/landing/landing';
import { exigirAdmin, exigirSesion } from './services/acceso.guard';
import { avisarAlSalir } from './services/salida.guard';

// Solo la portada va en el paquete inicial. El resto se baja al entrar, y asi
// el banco de preguntas no viaja hasta que alguien abre los tests.
const test = () => import('./pages/test/test').then((m) => m.Test);

export const routes: Routes = [
  // portada de la demo: siempre abierta
  { path: '', component: Landing },

  // los tests y simulacros piden sesion
  {
    path: 'tests',
    loadComponent: () => import('./pages/inicio/inicio').then((m) => m.Inicio),
    canActivate: [exigirSesion],
  },
  // salir de un test a medias pide confirmarlo
  {
    path: 'test/:tema/:fuente',
    loadComponent: test,
    canActivate: [exigirSesion],
    canDeactivate: [avisarAlSalir],
  },
  {
    path: 'test/:tema',
    loadComponent: test,
    canActivate: [exigirSesion],
    canDeactivate: [avisarAlSalir],
  },

  // panel para las cuentas, las clases, los apuntes y las dudas: solo para el rol admin
  {
    path: 'admin',
    loadComponent: () => import('./pages/admin/admin').then((m) => m.Admin),
    canActivate: [exigirAdmin],
  },

  // Clases grabadas: las ve cualquier alumno con sesion
  {
    path: 'clases',
    loadComponent: () => import('./pages/clases/clases').then((m) => m.Clases),
    canActivate: [exigirSesion],
  },

  // Dudas comunes: las ve cualquier alumno con sesion. Solo el admin las
  // escribe, desde el panel.
  {
    path: 'dudas',
    loadComponent: () => import('./pages/dudas/dudas').then((m) => m.Dudas),
    canActivate: [exigirSesion],
  },

  // Flashcards grupales: las escriben los alumnos y las revisa el profesor
  {
    path: 'flashcards-grupales',
    loadComponent: () => import('./pages/flashcards/flashcards').then((m) => m.Flashcards),
    canActivate: [exigirSesion],
  },

  // Apuntes en PDF: los ve cualquier alumno con sesion. Se descargan marcados
  // con su nombre y su DNI.
  {
    path: 'apuntes',
    loadComponent: () => import('./pages/apuntes/apuntes').then((m) => m.Apuntes),
    canActivate: [exigirSesion],
  },

  // sin registro: se entra con las cuentas de prueba o con las que cree el admin
  { path: 'login', loadComponent: () => import('./pages/login/login').then((m) => m.Login) },

  { path: '**', redirectTo: '' },
];
