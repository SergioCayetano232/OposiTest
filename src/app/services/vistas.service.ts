import { Injectable, inject } from '@angular/core';
import { ProgresoService } from './progreso.service';

const CLAVE_VISTAS = 'oposi-test-vistas';

export type Vistas = Record<string, number[]>;

// Se unen (y no se sustituyen) para no "desver" preguntas que este
// navegador ya habia sacado y aun no habia podido subir.
export function unirVistas(locales: Vistas, delServidor: Vistas): Vistas {
  const unidas = { ...locales };
  for (const [clave, ids] of Object.entries(delServidor)) {
    unidas[clave] = [...new Set([...(locales[clave] ?? []), ...ids])];
  }
  return unidas;
}

// Aparte de PreguntasService para que la portada, que solo fusiona y limpia,
// no arrastre el banco de preguntas entero.
@Injectable({ providedIn: 'root' })
export class VistasService {
  private progreso = inject(ProgresoService);

  // Lee del navegador los ids ya vistos, agrupados por tema
  leer(): Vistas {
    try {
      const guardado = localStorage.getItem(CLAVE_VISTAS);
      return guardado ? JSON.parse(guardado) : {};
    } catch {
      return {};
    }
  }

  private guardar(vistas: Vistas) {
    localStorage.setItem(CLAVE_VISTAS, JSON.stringify(vistas));
  }

  marcar(tema: string, ids: number[]) {
    const vistas = this.leer();
    const previas = vistas[tema] ?? [];
    vistas[tema] = [...previas, ...ids];
    this.guardar(vistas);
    // Al servidor solo el bloque que ha cambiado, no todo el historial
    this.progreso.subir({ vistas: { [tema]: vistas[tema] } });
  }

  reiniciar(tema: string) {
    const vistas = this.leer();
    vistas[tema] = [];
    this.guardar(vistas);
    // El array vacio tambien viaja: asi el reinicio le vale en todos sus equipos
    this.progreso.subir({ vistas: { [tema]: [] } });
  }

  // Mete las vistas que vienen del servidor, uniendolas con las de aqui
  fusionar(delServidor: Vistas) {
    this.guardar(unirVistas(this.leer(), delServidor));
  }

  // Al cerrar sesion, para que el siguiente alumno de este equipo empiece limpio
  limpiar() {
    localStorage.removeItem(CLAVE_VISTAS);
  }
}
