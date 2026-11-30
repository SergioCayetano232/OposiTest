import { Injectable, inject } from '@angular/core';
import { Intento } from '../models/intento';
import { ProgresoService } from './progreso.service';

const CLAVE = 'oposi-test-intentos';

@Injectable({ providedIn: 'root' })
export class EstadisticasService {
  private progreso = inject(ProgresoService);

  guardar(intento: Intento) {
    const todos = this.getTodos();
    todos.push(intento);
    localStorage.setItem(CLAVE, JSON.stringify(todos));

    // Y al servidor, para que le siga en cualquier dispositivo. Va sin await:
    // si la red falla ya esta guardado arriba, y no queremos que el alumno
    // espere para ver su nota.
    this.progreso.subir({ intento });
  }

  getTodos(): Intento[] {
    try {
      const guardado = localStorage.getItem(CLAVE);
      return guardado ? JSON.parse(guardado) : [];
    } catch {
      return [];
    }
  }

  // Mete en el navegador los intentos que vienen del servidor, sin repetir
  // los que ya estaban (dos intentos son el mismo si coinciden tema y fecha).
  fusionar(delServidor: Intento[]) {
    const locales = this.getTodos();
    const clave = (i: Intento) => `${i.tema}|${i.fecha}`;
    const yaEstan = new Set(locales.map(clave));

    const nuevos = delServidor.filter((i) => !yaEstan.has(clave(i)));
    if (!nuevos.length) return;

    const todos = [...locales, ...nuevos].sort((a, b) => a.fecha.localeCompare(b.fecha));
    localStorage.setItem(CLAVE, JSON.stringify(todos));
  }

  // Al cerrar sesion: que el siguiente que entre en este equipo no vea
  // los tests del anterior.
  limpiar() {
    localStorage.removeItem(CLAVE);
  }

  getPorTema(tema: string): Intento[] {
    return this.getTodos().filter((i) => i.tema === tema);
  }

  numIntentos(tema: string): number {
    return this.getPorTema(tema).length;
  }

  mejorNota(tema: string): number | null {
    const notas = this.getPorTema(tema).map((i) => i.nota);
    return notas.length ? Math.max(...notas) : null;
  }
}
