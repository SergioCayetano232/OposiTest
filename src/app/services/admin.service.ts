import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Alumno, CambiosAlumno } from '../models/usuario';
import { AuthService, ErrorAuth } from './auth.service';

// Respuestas que devuelve el panel de admin
interface RespuestaAlumnos {
  codigo: number;
  mensaje: string;
  alumnos: Alumno[];
}

interface RespuestaAlumno {
  codigo: number;
  mensaje: string;
  alumno: Alumno;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private url = `${environment.urlApi}/admin`;

  // Todas las llamadas del panel van firmadas con el token del admin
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

  async listarAlumnos(): Promise<Alumno[]> {
    try {
      const respuesta = await firstValueFrom(
        this.http.get<RespuestaAlumnos>(`${this.url}/alumnos`, { headers: this.cabeceras })
      );
      return respuesta.alumnos;
    } catch (error) {
      throw this.convertirError(error);
    }
  }

  // Crea la cuenta ya lista para entrar
  async crearAlumno(
    email: string,
    password: string,
    nombre: string,
    dni: string
  ): Promise<Alumno> {
    try {
      const respuesta = await firstValueFrom(
        this.http.post<RespuestaAlumno>(
          `${this.url}/alumnos`,
          { email, password, nombre, dni },
          { headers: this.cabeceras }
        )
      );
      return respuesta.alumno;
    } catch (error) {
      throw this.convertirError(error);
    }
  }

  // Solo viaja lo que cambia: lo que no se manda se queda como estaba
  async editarAlumno(id: string, cambios: CambiosAlumno): Promise<Alumno> {
    try {
      const respuesta = await firstValueFrom(
        this.http.patch<RespuestaAlumno>(`${this.url}/alumno/${id}`, cambios, {
          headers: this.cabeceras,
        })
      );
      return respuesta.alumno;
    } catch (error) {
      throw this.convertirError(error);
    }
  }

  async borrarAlumno(id: string): Promise<string> {
    try {
      const respuesta = await firstValueFrom(
        this.http.delete<RespuestaAlumno>(`${this.url}/alumno/${id}`, { headers: this.cabeceras })
      );
      return respuesta.mensaje;
    } catch (error) {
      throw this.convertirError(error);
    }
  }
}
