import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Duda, DatosDuda } from '../models/duda';
import { AuthService, ErrorAuth } from './auth.service';

interface RespuestaDudas {
  codigo: number;
  mensaje: string;
  dudas: Duda[];
}

interface RespuestaDuda {
  codigo: number;
  mensaje: string;
  duda: Duda;
}

/**
 * Habla con /api/dudas y /api/duda/:id.
 *
 * Leerlas lo puede hacer cualquier alumno con sesion; escribirlas, borrarlas
 * y editarlas solo el admin (eso lo comprueba el servidor, no aqui).
 */
@Injectable({ providedIn: 'root' })
export class DudasService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private url = `${environment.urlApi}/dudas`;
  private urlDuda = `${environment.urlApi}/duda`;

  private get cabeceras(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.auth.getToken() ?? ''}` });
  }

  private convertirError(error: unknown): ErrorAuth {
    const fallo = error as HttpErrorResponse;
    const mensaje =
      fallo.status === 0
        ? 'no hemos podido conectar con el servidor, intentalo de nuevo'
        : fallo.error?.mensaje ?? 'ha ocurrido un error inesperado';
    return new ErrorAuth(mensaje, fallo.error?.codigo ?? 0);
  }

  async listar(): Promise<Duda[]> {
    try {
      const respuesta = await firstValueFrom(
        this.http.get<RespuestaDudas>(this.url, { headers: this.cabeceras })
      );
      return respuesta.dudas;
    } catch (error) {
      throw this.convertirError(error);
    }
  }

  async crear(datos: DatosDuda): Promise<Duda> {
    try {
      const respuesta = await firstValueFrom(
        this.http.post<RespuestaDuda>(this.url, datos, { headers: this.cabeceras })
      );
      return respuesta.duda;
    } catch (error) {
      throw this.convertirError(error);
    }
  }

  async editar(id: string, datos: DatosDuda): Promise<Duda> {
    try {
      const respuesta = await firstValueFrom(
        this.http.patch<RespuestaDuda>(`${this.urlDuda}/${id}`, datos, { headers: this.cabeceras })
      );
      return respuesta.duda;
    } catch (error) {
      throw this.convertirError(error);
    }
  }

  async borrar(id: string): Promise<string> {
    try {
      const respuesta = await firstValueFrom(
        this.http.delete<RespuestaDuda>(`${this.urlDuda}/${id}`, { headers: this.cabeceras })
      );
      return respuesta.mensaje;
    } catch (error) {
      throw this.convertirError(error);
    }
  }
}
