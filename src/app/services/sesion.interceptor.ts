import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { SincronizarService } from './sincronizar.service';

// El formulario de acceso gestiona sus propios 401 (contraseña mal puesta):
// esos no cierran sesion ni mandan a ningun sitio.
const RUTA_LOGIN = `${environment.urlApi}/auth/login`;

/**
 * Si la API contesta 401 es que la sesion ya no vale: el token ha caducado o
 * la cuenta se ha borrado (desde el panel o en la restauracion de la noche).
 * En vez de dejar a la persona viendo errores en cada pantalla, se cierra la
 * sesion y se la lleva a la pantalla de acceso con un aviso.
 */
export const sesionInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const auth = inject(AuthService);
  const sincronizar = inject(SincronizarService);
  const router = inject(Router);

  return siguiente(peticion).pipe(
    catchError((error: unknown) => {
      const caducada =
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !peticion.url.startsWith(RUTA_LOGIN) &&
        // si llegan varios 401 a la vez, solo actua el primero
        auth.haEntrado();

      if (caducada) {
        // Lo mismo que al pulsar "Salir": que no quede su progreso en este equipo
        sincronizar.alSalir();
        auth.cerrarSesion();
        auth.avisoSesion.set('Tu sesión ha terminado. Vuelve a entrar.');
        router.navigate(['/login']);
      }

      return throwError(() => error);
    })
  );
};
