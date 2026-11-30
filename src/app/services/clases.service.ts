import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Clase, DatosClase } from '../models/clase';
import { AuthService, ErrorAuth } from './auth.service';

interface RespuestaClases {
  codigo: number;
  mensaje: string;
  clases: Clase[];
}

interface RespuestaClase {
  codigo: number;
  mensaje: string;
  clase: Clase;
}

/**
 * Habla con /api/clases y /api/clase/:id.
 *
 * Listar lo puede hacer cualquier alumno con sesion; crear, editar y borrar
 * solo el admin (eso lo comprueba el servidor, no aqui).
 */
@Injectable({ providedIn: 'root' })
export class ClasesService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private url = `${environment.urlApi}/clases`;
  private urlClase = `${environment.urlApi}/clase`;

  private get cabeceras(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.auth.getToken() ?? ''}` });
  }

  // Traduce el fallo del backend a un error nuestro con su mensaje
  private convertirError(error: unknown): ErrorAuth {
    const fallo = error as HttpErrorResponse;
    const mensaje =
      fallo.status === 0
        ? 'no hemos podido conectar con el servidor, intentalo de nuevo'
        : fallo.error?.mensaje ?? 'ha ocurrido un error inesperado';
    return new ErrorAuth(mensaje, fallo.error?.codigo ?? 0);
  }

  async listar(): Promise<Clase[]> {
    try {
      const respuesta = await firstValueFrom(
        this.http.get<RespuestaClases>(this.url, { headers: this.cabeceras })
      );
      return respuesta.clases;
    } catch (error) {
      throw this.convertirError(error);
    }
  }

  async crear(datos: DatosClase): Promise<Clase> {
    try {
      const respuesta = await firstValueFrom(
        this.http.post<RespuestaClase>(this.url, datos, { headers: this.cabeceras })
      );
      return respuesta.clase;
    } catch (error) {
      throw this.convertirError(error);
    }
  }

  async editar(id: string, datos: DatosClase): Promise<Clase> {
    try {
      const respuesta = await firstValueFrom(
        this.http.patch<RespuestaClase>(`${this.urlClase}/${id}`, datos, {
          headers: this.cabeceras,
        })
      );
      return respuesta.clase;
    } catch (error) {
      throw this.convertirError(error);
    }
  }

  async borrar(id: string): Promise<string> {
    try {
      const respuesta = await firstValueFrom(
        this.http.delete<RespuestaClase>(`${this.urlClase}/${id}`, { headers: this.cabeceras })
      );
      return respuesta.mensaje;
    } catch (error) {
      throw this.convertirError(error);
    }
  }
}
