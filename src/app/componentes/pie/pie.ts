import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NAVIDAD } from '../../config/navidad';
import { Arbol } from '../navidad/arbol';
import { Muneco } from '../navidad/muneco';

@Component({
  selector: 'app-pie',
  imports: [RouterLink, Arbol, Muneco],
  templateUrl: './pie.html',
  styleUrl: './pie.css',
})
export class Pie {
  anio = new Date().getFullYear();
  navidad = NAVIDAD;
}
