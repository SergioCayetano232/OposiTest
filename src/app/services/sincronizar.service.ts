import { Injectable, inject } from '@angular/core';
import { EstadisticasService } from './estadisticas.service';
import { PreguntasService } from './preguntas.service';
import { ProgresoService } from './progreso.service';

/**
 * Une el progreso del navegador con el del servidor.
 *
 * Vive aparte de AuthService a proposito: ProgresoService necesita el token,
 * asi que inyecta AuthService, y si AuthService inyectase de vuelta al de
 * progreso tendriamos una dependencia circular. Este servicio se sienta
 * encima de los tres y lo llama quien inicia sesion.
 */
@Injectable({ providedIn: 'root' })
export class SincronizarService {
  private progreso = inject(ProgresoService);
  private estadisticas = inject(EstadisticasService);
  private preguntas = inject(PreguntasService);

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
}
