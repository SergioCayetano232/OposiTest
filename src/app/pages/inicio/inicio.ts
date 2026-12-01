import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideCalculator,
  LucideClipboardList,
  LucideDynamicIcon,
  LucideHandshake,
  LucideHardHat,
  LucideIcon,
  LucideListOrdered,
  LucidePenLine,
  LucideRotateCcw,
  LucideScale,
  LucideScrollText,
  LucideShieldCheck,
  LucideShuffle,
  LucideSnowflake,
  LucideTarget,
  LucideZap,
} from '@lucide/angular';
import { PreguntasService, Fuente } from '../../services/preguntas.service';
import { EstadisticasService } from '../../services/estadisticas.service';
import { VistasService } from '../../services/vistas.service';
import { NAVIDAD } from '../../config/navidad';
import { formatearNota } from '../../models/intento';
import { DobleToque } from '../../models/doble-toque';

export interface Tema {
  id: string;
  nombre: string;
  descripcion: string;
  icono: LucideIcon;
}

@Component({
  selector: 'app-inicio',
  imports: [
    RouterLink,
    NgTemplateOutlet,
    LucideDynamicIcon,
    LucideScale,
    LucideShuffle,
    LucideClipboardList,
    LucideTarget,
    LucideListOrdered,
    LucideZap,
    LucideRotateCcw,
    LucideSnowflake,
  ],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  private preguntasService = inject(PreguntasService);
  private estadisticasService = inject(EstadisticasService);
  private vistasService = inject(VistasService);

  navidad = NAVIDAD;

  // se toca para refrescar el progreso al reiniciar un bloque
  private version = signal(0);

  // Todos los bloques del temario. Los que no tienen preguntas no salen, para
  // no enseñar tarjetas con los contadores a cero.
  private todosLosTemas: Tema[] = [
    { id: 'convenio', nombre: 'Convenio Colectivo', descripcion: 'XI Convenio Colectivo', icono: LucideScrollText },
    { id: 'prl', nombre: 'Prevención de Riesgos', descripcion: 'Manual de prevención de riesgos', icono: LucideHardHat },
    { id: 'lengua', nombre: 'Lengua', descripcion: 'Gramática, ortografía y comprensión', icono: LucidePenLine },
    { id: 'mates', nombre: 'Matemáticas', descripcion: 'Cálculo, problemas y razonamiento', icono: LucideCalculator },
    { id: 'conducta', nombre: 'Código Ético de Conducta', descripcion: 'Código ético y normas de conducta', icono: LucideHandshake },
    { id: 'compliance', nombre: 'Manual de Compliance', descripcion: 'Manual de cumplimiento normativo', icono: LucideShieldCheck },
  ];

  temas = this.todosLosTemas.filter((t) => this.preguntasService.contarPorTema(t.id) > 0);

  numIgualdad(): number {
    return this.preguntasService.contarPorEtiqueta('igualdad');
  }

  numIgualdadIV(): number {
    return this.preguntasService.contarPorEtiqueta('iv-plan');
  }

  numPorFuente(temaId: string, fuente: Fuente): number {
    return this.preguntasService.contarPorTemaYFuente(temaId, fuente);
  }

  numExamen(): number {
    return this.preguntasService.getTodas().filter((p) => p.fuente === 'examen').length;
  }

  vistasPorFuente(temaId: string, fuente: Fuente): number {
    this.version(); // dependemos de la versión para refrescar al reiniciar
    return (
      this.preguntasService.contarPorTemaYFuente(temaId, fuente) -
      this.preguntasService.sinVerPorTema(temaId, fuente)
    );
  }

  vistasIgualdad(): number {
    this.version();
    return this.numIgualdad() - this.preguntasService.sinVerPorEtiqueta('igualdad');
  }

  vistasIgualdadIV(): number {
    this.version();
    return this.numIgualdadIV() - this.preguntasService.sinVerPorEtiqueta('iv-plan');
  }

  // Problemas de matemáticas: botón y progreso propios en su tarjeta
  numProblemas(): number {
    return this.preguntasService.contarProblemasMates();
  }

  vistasProblemas(): number {
    this.version();
    return this.numProblemas() - this.preguntasService.sinVerProblemasMates();
  }

  numMixto(): number {
    return this.preguntasService.contarTestMixto();
  }

  vistasMixto(): number {
    this.version();
    return this.numMixto() - this.preguntasService.sinVerTestMixto();
  }

  // Reiniciar borra lo visto, asi que el mismo boton pide un segundo toque
  reinicio = new DobleToque();

  pulsarReiniciar(clave: string) {
    if (!this.reinicio.tocar(clave)) return;
    this.vistasService.reiniciar(clave);
    this.version.update((v) => v + 1);
  }

  intentos(temaId: string): number {
    return this.estadisticasService.numIntentos(temaId);
  }

  textoIntentos(temaId: string): string {
    const n = this.intentos(temaId);
    return n === 1 ? '1 intento' : `${n} intentos`;
  }

  mejorNota(temaId: string): string {
    const nota = this.estadisticasService.mejorNota(temaId);
    return nota === null ? '' : formatearNota(nota);
  }
}
