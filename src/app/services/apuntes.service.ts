import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Apunte, DatosApunte } from '../models/apunte';
import { AuthService, ErrorAuth } from './auth.service';

interface RespuestaApuntes {
  codigo: number;
  mensaje: string;
  apuntes: Apunte[];
}

interface RespuestaApunte {
  codigo: number;
  mensaje: string;
  apunte: Apunte;
}

/**
 * Habla con /api/apuntes y /api/apunte/:id.
 *
 * Listar y descargar lo puede hacer cualquier alumno con sesion; subir y
 * borrar solo el admin (eso lo comprueba el servidor, no aqui).
 */
@Injectable({ providedIn: 'root' })
export class ApuntesService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private url = `${environment.urlApi}/apuntes`;
  private urlApunte = `${environment.urlApi}/apunte`;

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

  async listar(): Promise<Apunte[]> {
    try {
      const respuesta = await firstValueFrom(
        this.http.get<RespuestaApuntes>(this.url, { headers: this.cabeceras })
      );
      return respuesta.apuntes;
    } catch (error) {
      throw this.convertirError(error);
    }
  }

  async subir(datos: DatosApunte): Promise<Apunte> {
    try {
      const respuesta = await firstValueFrom(
        this.http.post<RespuestaApunte>(this.url, datos, { headers: this.cabeceras })
      );
      return respuesta.apunte;
    } catch (error) {
      throw this.convertirError(error);
    }
  }

  async borrar(id: string): Promise<string> {
    try {
      const respuesta = await firstValueFrom(
        this.http.delete<RespuestaApunte>(`${this.urlApunte}/${id}`, { headers: this.cabeceras })
      );
      return respuesta.mensaje;
    } catch (error) {
      throw this.convertirError(error);
    }
  }

  /**
   * Baja el PDF ya marcado y se lo guarda al alumno.
   *
   * Va como blob y no como un enlace normal porque la peticion necesita el
   * token: un <a href> no lo lleva y el servidor contestaria un 401.
   */
  async descargar(apunte: Apunte): Promise<void> {
    try {
      const pdf = await firstValueFrom(
        this.http.get(`${this.urlApunte}/${apunte._id}`, {
          headers: this.cabeceras,
          responseType: 'blob',
        })
      );

      // El navegador no deja guardar un fichero sin que medie un clic, asi
      // que se crea un enlace invisible, se pulsa solo y se tira
      const url = URL.createObjectURL(pdf);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `${apunte.titulo}.pdf`;
      enlace.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      // Al pedir un blob, el mensaje de error tambien llega como blob, asi
      // que hay que leerlo antes de poder enseñarlo
      const fallo = error as HttpErrorResponse;

      if (fallo.error instanceof Blob) {
        try {
          const texto = JSON.parse(await fallo.error.text());
          throw new ErrorAuth(texto.mensaje ?? 'no hemos podido preparar el PDF', texto.codigo ?? 0);
        } catch (fallaLectura) {
          if (fallaLectura instanceof ErrorAuth) throw fallaLectura;
        }
      }

      throw this.convertirError(error);
    }
  }
}
