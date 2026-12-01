import { Routes } from '@angular/router';
import { Landing } from './pages/landing/landing';
import { Inicio } from './pages/inicio/inicio';
import { Test } from './pages/test/test';
import { Login } from './pages/login/login';
import { Apuntes } from './pages/apuntes/apuntes';
import { Clases } from './pages/clases/clases';
import { Dudas } from './pages/dudas/dudas';
import { Flashcards } from './pages/flashcards/flashcards';
import { Admin } from './pages/admin/admin';
import { exigirAdmin, exigirSesion } from './services/acceso.guard';
import { avisarAlSalir } from './services/salida.guard';

export const routes: Routes = [
  // portada de la demo: siempre abierta
  { path: '', component: Landing },

  // los tests y simulacros piden sesion
  { path: 'tests', component: Inicio, canActivate: [exigirSesion] },
  // salir de un test a medias pide confirmarlo
  {
    path: 'test/:tema/:fuente',
    component: Test,
    canActivate: [exigirSesion],
    canDeactivate: [avisarAlSalir],
  },
  {
    path: 'test/:tema',
    component: Test,
    canActivate: [exigirSesion],
    canDeactivate: [avisarAlSalir],
  },

  // panel para las cuentas, las clases, los apuntes y las dudas: solo para el rol admin
  { path: 'admin', component: Admin, canActivate: [exigirAdmin] },

  // Clases grabadas: las ve cualquier alumno con sesion
  { path: 'clases', component: Clases, canActivate: [exigirSesion] },

  // Dudas comunes: las ve cualquier alumno con sesion. Solo el admin las
  // escribe, desde el panel.
  { path: 'dudas', component: Dudas, canActivate: [exigirSesion] },

  // Flashcards grupales: las escriben los alumnos y las revisa el profesor
  { path: 'flashcards-grupales', component: Flashcards, canActivate: [exigirSesion] },

  // Apuntes en PDF: los ve cualquier alumno con sesion. Se descargan marcados
  // con su nombre y su DNI.
  { path: 'apuntes', component: Apuntes, canActivate: [exigirSesion] },

  // sin registro: se entra con las cuentas de prueba o con las que cree el admin
  { path: 'login', component: Login },

  { path: '**', redirectTo: '' },
];
