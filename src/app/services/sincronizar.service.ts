import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { EstadisticasService } from './estadisticas.service';
import { PreguntasService } from './preguntas.service';
import { ProgresoService } from './progreso.service';

// Vive aparte de AuthService a proposito: ProgresoService ya inyecta AuthService,
// y si AuthService inyectase el de progreso habria una dependencia circular.
@Injectable({ providedIn: 'root' })
export class SincronizarService {
  private progreso = inject(ProgresoService);
  private estadisticas = inject(EstadisticasService);
  private preguntas = inject(PreguntasService);
  private auth = inject(AuthService);
  private router = inject(Router);

  // Al entrar: baja lo que el alumno tenga guardado y lo mezcla con lo de
  // este navegador. Si falla, se sigue con lo local y ya se subira luego.
  async alEntrar(): Promise<void> {
    const guardado = await this.progreso.bajar();
    if (!guardado) return;

    this.estadisticas.fusionar(guardado.intentos);
    this.preguntas.fusionarVistas(guardado.vistas);
  }

  // Al salir: borramos su progreso de este equipo. Esta a salvo en el
  // servidor, y asi el siguiente que entre no ve los tests del anterior.
  alSalir(): void {
    this.estadisticas.limpiar();
    this.preguntas.limpiarVistas();
  }

  // El boton de Salir, que esta en la cabecera y en el pie. Primero se va a la
  // portada: si hay un test a medias y decide quedarse, la sesion sigue abierta.
  // Ya en la portada no hay que navegar (el router lo daria por fallido).
  async salir(): Promise<void> {
    const enPortada = this.router.url === '/';
    if (!enPortada && !(await this.router.navigate(['/']))) return;
    this.alSalir();
    this.auth.cerrarSesion();
  }
}
