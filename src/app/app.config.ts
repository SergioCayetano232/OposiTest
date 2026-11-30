import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { sesionInterceptor } from './services/sesion.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      // Sin esto, un enlace a una seccion (#algo) cambia la url pero no baja.
      // anchorScrolling: baja al id del fragment.
      // scrollPositionRestoration: al cambiar de pagina, empieza arriba.
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' })
    ),
    // Necesario para poder llamar a la API del backend. El interceptor cierra
    // la sesion si la API dice que ya no vale (401).
    provideHttpClient(withInterceptors([sesionInterceptor]))
  ]
};
