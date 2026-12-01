import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LucideBell } from '@lucide/angular';
import { NAVIDAD } from '../../config/navidad';
import { AuthService } from '../../services/auth.service';
import { SincronizarService } from '../../services/sincronizar.service';
import { Arbol } from '../navidad/arbol';
import { Muneco } from '../navidad/muneco';

@Component({
  selector: 'app-pie',
  imports: [RouterLink, Arbol, Muneco, LucideBell],
  templateUrl: './pie.html',
  styleUrl: './pie.css',
})
export class Pie {
  auth = inject(AuthService);
  private sincronizar = inject(SincronizarService);
  private router = inject(Router);
  anio = new Date().getFullYear();
  navidad = NAVIDAD;

  salir() {
    this.sincronizar.salir();
    this.router.navigate(['/']);
  }
}
