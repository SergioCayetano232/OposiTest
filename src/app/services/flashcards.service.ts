import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { DatosFlashcard, Flashcard, RespuestaEstudio, VotoFlashcard } from '../models/flashcard';
import { AuthService, ErrorAuth } from './auth.service';

interface RespuestaLista {
  flashcards: Flashcard[];
}

interface RespuestaTarjeta {
  flashcard: Flashcard;
}

/**
 * Habla con /api/flashcards. Crear, leer y votar lo puede hacer cualquier
 * alumno con sesion; verificar y borrar, solo el admin (lo comprueba el servidor).
 */
@Injectable({ providedIn: 'root' })
export class FlashcardsService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private url = `${environment.urlApi}/flashcards`;

  private get cabeceras(): HttpHeaders {
    return new HttpHeaders({ Authorization: `Bearer ${this.auth.getToken() ?? ''}` });
  }

  private async pedir<T>(peticion: Observable<T>): Promise<T> {
    try {
      return await firstValueFrom(peticion);
    } catch (error) {
      const fallo = error as HttpErrorResponse;
      const mensaje =
        fallo.status === 0
          ? 'no hemos podido conectar con el servidor, intentalo de nuevo'
          : fallo.error?.mensaje ?? 'ha ocurrido un error inesperado';
      throw new ErrorAuth(mensaje, fallo.error?.codigo ?? 0);
    }
  }

  async listar(): Promise<Flashcard[]> {
    const r = await this.pedir(this.http.get<RespuestaLista>(this.url, { headers: this.cabeceras }));
    return r.flashcards;
  }

  async crear(datos: DatosFlashcard): Promise<Flashcard> {
    const r = await this.pedir(
      this.http.post<RespuestaTarjeta>(this.url, datos, { headers: this.cabeceras })
    );
    return r.flashcard;
  }

  async votar(id: string, voto: VotoFlashcard): Promise<Flashcard> {
    return this.modificar(id, { voto });
  }

  async repasar(id: string, repaso: RespuestaEstudio): Promise<Flashcard> {
    return this.modificar(id, { repaso });
  }

  async verificar(id: string): Promise<Flashcard> {
    return this.modificar(id, { accion: 'verificar' });
  }

  async borrar(id: string): Promise<void> {
    await this.pedir(
      this.http.delete(this.url, { headers: this.cabeceras, params: { id } })
    );
  }

  private async modificar(id: string, cuerpo: object): Promise<Flashcard> {
    const r = await this.pedir(
      this.http.patch<RespuestaTarjeta>(this.url, cuerpo, {
        headers: this.cabeceras,
        params: { id },
      })
    );
    return r.flashcard;
  }
}
