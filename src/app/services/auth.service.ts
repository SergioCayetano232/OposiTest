import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { RespuestaAuth, Usuario } from '../models/usuario';

const CLAVE_TOKEN = 'oposi-test-token';
const CLAVE_USUARIO = 'oposi-test-usuario';

// Si tarda mas de esto avisamos de que sigue trabajando. Con las funciones de
// Vercel casi nunca salta; se queda por si la conexion del alumno va mal.
const MS_PARA_AVISAR = 4000;

// El backend responde con este codigo cuando la cuenta existe pero no esta verificada
export const CODIGO_SIN_VERIFICAR = 8;

// Error con el codigo del backend dentro, para poder reaccionar a cada caso
export class ErrorAuth extends Error {
  constructor(mensaje: string, public codigo: number) {
    super(mensaje);
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private url = `${environment.urlApi}/auth`;

  // El usuario de la sesion; al cambiar, las pantallas se refrescan solas
  usuario = signal<Usuario | null>(this.leerUsuarioGuardado());
  haEntrado = computed(() => this.usuario() !== null);

  // Solo el admin ve el panel de alumnos
  esAdmin = computed(() => this.usuario()?.rol === 'admin');

  // Se enciende cuando el servidor tarda en contestar
  despertando = signal(false);

  private leerUsuarioGuardado(): Usuario | null {
    // Si el token ya caduco, hacemos como si no hubiera sesion: si no, el
    // alumno se veria "dentro" pero todo le fallaria con un 401.
    if (this.tokenCaducado()) {
      localStorage.removeItem(CLAVE_TOKEN);
      localStorage.removeItem(CLAVE_USUARIO);
      return null;
    }

    try {
      const guardado = localStorage.getItem(CLAVE_USUARIO);
      return guardado ? JSON.parse(guardado) : null;
    } catch {
      return null;
    }
  }

  // Mira la fecha de caducidad que el token lleva dentro. No valida la firma
  // (eso solo puede hacerlo el servidor); es solo para no enseñar una sesion
  // que sabemos que ya no vale.
  private tokenCaducado(): boolean {
    const token = localStorage.getItem(CLAVE_TOKEN);
    if (!token) return false; // sin token no hay nada que caducar

    try {
      // Un JWT son tres partes separadas por puntos; la de en medio son datos
      const datos = JSON.parse(atob(token.split('.')[1]));
      if (!datos.exp) return false;
      // exp viene en segundos, Date.now() en milisegundos
      return datos.exp * 1000 < Date.now();
    } catch {
      // Token con una pinta rara: que lo rechace el servidor
      return false;
    }
  }

  getToken(): string | null {
    return localStorage.getItem(CLAVE_TOKEN);
  }

  private guardarSesion(token: string, usuario: Usuario) {
    localStorage.setItem(CLAVE_TOKEN, token);
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
    this.usuario.set(usuario);
  }

  cerrarSesion() {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
    this.usuario.set(null);
  }

  // Manda la peticion y saca el mensaje del backend si algo falla
  private async llamar(ruta: string, datos: object): Promise<RespuestaAuth> {
    // Si tarda demasiado avisamos, para que no parezca que se ha colgado
    const aviso = setTimeout(() => this.despertando.set(true), MS_PARA_AVISAR);

    try {
      return await firstValueFrom(this.http.post<RespuestaAuth>(`${this.url}/${ruta}`, datos));
    } catch (error) {
      const fallo = error as HttpErrorResponse;
      // status 0 = no hubo respuesta, casi siempre el servidor esta apagado o dormido
      const mensaje =
        fallo.status === 0
          ? 'no hemos podido conectar con el servidor, intentalo de nuevo'
          : fallo.error?.mensaje ?? 'ha ocurrido un error inesperado';
      throw new ErrorAuth(mensaje, fallo.error?.codigo ?? 0);
    } finally {
      clearTimeout(aviso);
      this.despertando.set(false);
    }
  }

  // Crea la cuenta. Todavia no da acceso: hay que verificar el codigo del email.
  async registrar(email: string, password: string): Promise<string> {
    const respuesta = await this.llamar('Registro', { email, password });
    return respuesta.mensaje;
  }

  // Comprueba el codigo del email y deja la sesion iniciada
  async verificar(email: string, codigo: string): Promise<void> {
    const respuesta = await this.llamar('Verificar', { email, codigo });
    this.guardarSesion(respuesta.token!, respuesta.usuario!);
  }

  // Entra un usuario que ya verifico su cuenta
  async entrar(email: string, password: string): Promise<void> {
    const respuesta = await this.llamar('login', { email, password });
    this.guardarSesion(respuesta.token!, respuesta.usuario!);
  }
}
