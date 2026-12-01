import { Component, computed, inject, signal } from '@angular/core';
import { LucideDynamicIcon, LucidePenLine } from '@lucide/angular';
import { DudasService } from '../../services/dudas.service';
import { AuthService, ErrorAuth } from '../../services/auth.service';
import { Duda, TemaDuda, TEMAS_DUDA, buscarTema } from '../../models/duda';

// Las dudas de un mismo bloque, ya juntas para pintarlas
interface GrupoDudas {
  tema: TemaDuda;
  dudas: Duda[];
}

// Un trozo de la respuesta: o un parrafo suelto, o una lista de guiones
interface TrozoRespuesta {
  tipo: 'parrafo' | 'lista';
  texto?: string;
  puntos?: string[];
}

/**
 * Las dudas comunes tal y como las ve el alumno: agrupadas por bloque y
 * plegadas, para poder buscar la suya de un vistazo. Escribirlas es cosa
 * del panel de admin.
 */
@Component({
  selector: 'app-dudas',
  imports: [LucideDynamicIcon, LucidePenLine],
  templateUrl: './dudas.html',
  styleUrl: './dudas.css',
})
export class Dudas {
  private dudasService = inject(DudasService);
  auth = inject(AuthService); // publico: la plantilla recuerda al admin donde se escriben

  dudas = signal<Duda[]>([]);
  cargando = signal(true);
  error = signal('');

  // Que dudas estan abiertas. Empiezan todas plegadas: asi se ven los asuntos
  // de un vistazo y el alumno abre la que le interesa.
  private abiertas = signal(new Set<string>());

  // Filtro por bloque; 'todos' las enseña todas
  filtro = signal('todos');

  constructor() {
    this.cargar();
  }

  async cargar() {
    this.cargando.set(true);
    this.error.set('');
    try {
      this.dudas.set(await this.dudasService.listar());
    } catch (fallo) {
      this.error.set((fallo as ErrorAuth).message);
    } finally {
      this.cargando.set(false);
    }
  }

  // Solo los bloques que tienen alguna duda: no enseñamos filtros vacios
  temasConDudas = computed<TemaDuda[]>(() => {
    const usados = new Set(this.dudas().map((d) => d.tema));
    return TEMAS_DUDA.filter((t) => usados.has(t.id));
  });

  // Las dudas agrupadas por bloque, en el orden de TEMAS_DUDA
  grupos = computed<GrupoDudas[]>(() => {
    const filtro = this.filtro();
    const visibles = filtro === 'todos' ? this.dudas() : this.dudas().filter((d) => d.tema === filtro);

    return this.temasConDudas()
      .map((tema) => ({ tema, dudas: visibles.filter((d) => d.tema === tema.id) }))
      .filter((grupo) => grupo.dudas.length > 0);
  });

  cambiarFiltro(id: string) {
    this.filtro.set(id);
  }

  estaAbierta(duda: Duda): boolean {
    return this.abiertas().has(duda._id);
  }

  alternar(duda: Duda) {
    this.abiertas.update((abiertas) => {
      // Copia nueva para que el signal se entere del cambio
      const siguiente = new Set(abiertas);
      siguiente.has(duda._id) ? siguiente.delete(duda._id) : siguiente.add(duda._id);
      return siguiente;
    });
  }

  // Parte la respuesta en parrafos y listas. El profesor escribe normal:
  // linea en blanco = parrafo nuevo, linea que empieza por guion = punto
  // de una lista.
  trozos(respuesta: string): TrozoRespuesta[] {
    const trozos: TrozoRespuesta[] = [];
    let lista: string[] = [];

    // Cierra la lista que se estuviera montando, si habia alguna
    const cerrarLista = () => {
      if (lista.length) {
        trozos.push({ tipo: 'lista', puntos: lista });
        lista = [];
      }
    };

    for (const linea of respuesta.split('\n')) {
      const limpia = linea.trim();

      if (!limpia) {
        cerrarLista();
        continue;
      }

      // Vale tanto con guion normal como con el guion largo
      if (limpia.startsWith('-') || limpia.startsWith('—') || limpia.startsWith('•')) {
        lista.push(limpia.slice(1).trim());
      } else {
        cerrarLista();
        trozos.push({ tipo: 'parrafo', texto: limpia });
      }
    }

    cerrarLista();
    return trozos;
  }

  buscarTema = buscarTema;
}
