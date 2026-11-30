import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Intento } from '../models/intento';
import { AuthService } from './auth.service';

export interface ProgresoGuardado {
  intentos: Intento[];
  vistas: Record<string, number[]>;
}

interface RespuestaProgreso {
  codigo: number;
  mensaje: string;
  intentos: Intento[];
  vistas: Record<string, number[]>;
}

/**
 * Habla con /api/progreso.
 *
 * Es la parte "de servidor" del progreso. Quien lo usa son EstadisticasService
 * y PreguntasService, que siguen guardando en el navegador y ademas llaman
 * aqui: asi el alumno no pierde nada si falla la red, y al entrar desde otro
 * dispositivo se le baja lo que tenia.
 */
@Injectable({ providedIn: 'root' })
export class ProgresoService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private url = `${environment.urlApi}/progreso`;

  private get cabeceras(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.auth.getToken() ?? ''}` });
  }

  // Baja todo el progreso del alumno. Devuelve null si algo falla: el que
  // llama se queda con lo que tenga en el navegador y sigue como si nada.
  async bajar(): Promise<ProgresoGuardado | null> {
    if (!this.auth.haEntrado()) return null;

    try {
      const respuesta = await firstValueFrom(
        this.http.get<RespuestaProgreso>(this.url, { headers: this.cabeceras })
      );
      return { intentos: respuesta.intentos ?? [], vistas: respuesta.vistas ?? {} };
    } catch {
      return null;
    }
  }

  // Sube un intento nuevo y/o las vistas de los bloques que hayan cambiado.
  // No devuelve nada ni lanza: guardar el progreso nunca debe cortarle el
  // test al alumno. Si falla, en el navegador ya esta guardado.
  async subir(datos: { intento?: Intento; vistas?: Record<string, number[]> }): Promise<void> {
    if (!this.auth.haEntrado()) return;

    try {
      await firstValueFrom(this.http.post(this.url, datos, { headers: this.cabeceras }));
    } catch {
      // en silencio a proposito
    }
  }
}
