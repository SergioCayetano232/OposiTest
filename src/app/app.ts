import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Cabecera } from './componentes/cabecera/cabecera';
import { Pie } from './componentes/pie/pie';
import { Nieve } from './componentes/navidad/nieve';
import { Trineo } from './componentes/navidad/trineo';
import { Estela } from './componentes/navidad/estela';
import { NAVIDAD } from './config/navidad';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Cabecera, Pie, Nieve, Trineo, Estela],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  navidad = NAVIDAD;

  saltarAlContenido(evento: Event) {
    evento.preventDefault();
    document.getElementById('contenido')?.focus();
  }
}
