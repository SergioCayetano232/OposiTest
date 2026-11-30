import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

// Para el resto de la app: sin sesion, al login
export const exigirSesion: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.haEntrado() ? true : router.createUrlTree(['/login']);
};

// Para el panel: ademas de sesion, hay que ser admin
export const exigirAdmin: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.haEntrado()) return router.createUrlTree(['/login']);
  return auth.esAdmin() ? true : router.createUrlTree(['/tests']);
};
