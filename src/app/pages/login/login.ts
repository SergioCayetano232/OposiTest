import { Component, OnDestroy, inject } from '@angular/core';
import { LucideArrowLeft } from '@lucide/angular';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, ErrorAuth } from '../../services/auth.service';
import { SincronizarService } from '../../services/sincronizar.service';

// Que boton esta esperando respuesta, para poner "Entrando…" solo en ese
type Envio = 'alumno' | 'admin' | 'formulario' | null;

@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink, LucideArrowLeft],
  templateUrl: './login.html',
  styleUrl: '../acceso.css',
})
export class Login implements OnDestroy {
  // publico porque la plantilla mira si el servidor tarda en contestar
  auth = inject(AuthService);
  private sincronizar = inject(SincronizarService);
  private router = inject(Router);

  email = '';
  password = '';
  error = '';
  enviando: Envio = null;

  entrar() {
    return this.intentar('formulario', () => this.auth.entrar(this.email, this.password));
  }

  entrarDemo(rol: 'alumno' | 'admin') {
    return this.intentar(rol, () => this.auth.entrarDemo(rol));
  }

  // El aviso de sesion terminada es para esta visita: si se va sin entrar, se quita
  ngOnDestroy() {
    this.auth.avisoSesion.set('');
  }

  private async intentar(envio: Envio, accion: () => Promise<void>) {
    this.error = '';
    this.enviando = envio;

    try {
      await accion();
      // Nos traemos su progreso antes de enseñarle los tests, para que las
      // notas y los bloques ya salgan con sus datos aunque venga de otro movil
      await this.sincronizar.alEntrar();
      // Como en la portada: el boton no suelta el "Entrando…" hasta que carga
      await this.router.navigate(['/tests']);
    } catch (fallo) {
      this.error = (fallo as ErrorAuth).message;
    } finally {
      this.enviando = null;
    }
  }
}
