import { Injectable, inject } from '@angular/core';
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

  // El boton de Salir, que esta en la cabecera y en el pie
  salir(): void {
    this.alSalir();
    this.auth.cerrarSesion();
  }
}
