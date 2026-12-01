import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideBrain,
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
import { NAVIDAD } from '../../config/navidad';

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

  navidad = NAVIDAD;

  // se toca para refrescar el progreso al reiniciar un bloque
  private version = signal(0);

  // Todos los bloques del temario. Los que no tienen preguntas se enseñan
  // abajo, en "Próximamente", en vez de salir con los contadores a cero.
  private todosLosTemas: Tema[] = [
    { id: 'convenio', nombre: 'Convenio Colectivo', descripcion: 'XI Convenio Colectivo', icono: LucideScrollText },
    { id: 'prl', nombre: 'Prevención de Riesgos', descripcion: 'Manual de prevención de riesgos', icono: LucideHardHat },
    { id: 'lengua', nombre: 'Lengua', descripcion: 'Gramática, ortografía y comprensión', icono: LucidePenLine },
    { id: 'mates', nombre: 'Matemáticas', descripcion: 'Cálculo, problemas y razonamiento', icono: LucideCalculator },
    { id: 'conducta', nombre: 'Código Ético de Conducta', descripcion: 'Código ético y normas de conducta', icono: LucideHandshake },
    { id: 'compliance', nombre: 'Manual de Compliance', descripcion: 'Manual de cumplimiento normativo', icono: LucideShieldCheck },
  ];

  temas = this.todosLosTemas.filter((t) => this.preguntasService.contarPorTema(t.id) > 0);

  // Bloques que aún no tienen preguntas: se enseñan como "Próximamente".
  proximos: Tema[] = [
    ...this.todosLosTemas.filter((t) => this.preguntasService.contarPorTema(t.id) === 0),
    { id: 'psicotecnicos', nombre: 'Psicotécnicos', descripcion: 'Razonamiento y aptitudes', icono: LucideBrain },
  ];

  // cuántas preguntas de Plan de Igualdad hay (bloque aparte)
  numIgualdad(): number {
    return this.preguntasService.contarPorEtiqueta('igualdad');
  }

  // cuántas preguntas hay del IV Plan de Igualdad (test independiente)
  numIgualdadIV(): number {
    return this.preguntasService.contarPorEtiqueta('iv-plan');
  }

  // cuántas preguntas hay de un tema y origen (para el contador de cada botón)
  numPorFuente(temaId: string, fuente: Fuente): number {
    return this.preguntasService.contarPorTemaYFuente(temaId, fuente);
  }

  // total de preguntas de examen (contador del simulacro real)
  numExamen(): number {
    return this.preguntasService.getTodas().filter((p) => p.fuente === 'examen').length;
  }

  // preguntas ya vistas de un bloque (tema+fuente)
  vistasPorFuente(temaId: string, fuente: Fuente): number {
    this.version(); // dependemos de la versión para refrescar al reiniciar
    return (
      this.preguntasService.contarPorTemaYFuente(temaId, fuente) -
      this.preguntasService.sinVerPorTema(temaId, fuente)
    );
  }

  // preguntas ya vistas del bloque de igualdad
  vistasIgualdad(): number {
    this.version();
    return this.numIgualdad() - this.preguntasService.sinVerPorEtiqueta('igualdad');
  }

  // preguntas ya vistas del IV Plan de Igualdad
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

  // Test mixto: contador del recuadro
  numMixto(): number {
    return this.preguntasService.contarTestMixto();
  }

  vistasMixto(): number {
    this.version();
    return this.numMixto() - this.preguntasService.sinVerTestMixto();
  }

  // reinicia el progreso de un bloque y refresca la vista
  reiniciar(clave: string) {
    this.preguntasService.reiniciarVistas(clave);
    this.version.update((v) => v + 1);
  }

  intentos(temaId: string): number {
    return this.estadisticasService.numIntentos(temaId);
  }

  mejorNota(temaId: string): number | null {
    return this.estadisticasService.mejorNota(temaId);
  }
}
