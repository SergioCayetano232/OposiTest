import { NgTemplateOutlet } from '@angular/common';
import {
  LucideArrowLeft,
  LucideArrowRight,
  LucideBadgeCheck,
  LucideCheck,
  LucideDynamicIcon,
  LucideHourglass,
  LucideLightbulb,
  LucideRepeat,
  LucideThumbsDown,
  LucideThumbsUp,
  LucideX,
} from '@lucide/angular';
import {
  Component,
  ElementRef,
  HostListener,
  Injector,
  OnDestroy,
  OnInit,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { DatosFlashcard, Flashcard, MAX_DORSO, MAX_FRENTE, VotoFlashcard } from '../../models/flashcard';
import { TEMAS_DUDA, buscarTema } from '../../models/duda';
import { AuthService } from '../../services/auth.service';
import { FlashcardsService } from '../../services/flashcards.service';
import { aislarDialogo } from '../../services/aislar-dialogo';

type FiltroEstado = 'todas' | 'pendiente' | 'verificada';

@Component({
  selector: 'app-flashcards',
  imports: [
    NgTemplateOutlet,
    LucideDynamicIcon,
    LucideLightbulb,
    LucideX,
    LucideArrowLeft,
    LucideArrowRight,
    LucideCheck,
    LucideBadgeCheck,
    LucideHourglass,
    LucideRepeat,
    LucideThumbsUp,
    LucideThumbsDown,
  ],
  templateUrl: './flashcards.html',
  styleUrl: './flashcards.css',
})
export class Flashcards implements OnInit, OnDestroy {
  private servicio = inject(FlashcardsService);
  auth = inject(AuthService);

  readonly temas = TEMAS_DUDA;
  readonly maxFrente = MAX_FRENTE;
  readonly maxDorso = MAX_DORSO;
  readonly buscarTema = buscarTema;

  tarjetas = signal<Flashcard[]>([]);
  cargando = signal(true);
  error = signal('');
  publicando = signal(false);
  aviso = signal('');

  // Formulario
  nuevoTema = signal('');
  nuevoFrente = signal('');
  nuevoDorso = signal('');

  filtroTema = signal('todos');
  filtroEstado = signal<FiltroEstado>('todas');

  // Las que el alumno ha dado la vuelta, y las que tienen una peticion en marcha
  giradas = signal(new Set<string>());
  ocupadas = signal(new Set<string>());

  numPendientes = computed(() => this.tarjetas().filter((t) => t.estado === 'pendiente').length);

  visibles = computed(() =>
    this.tarjetas().filter(
      (t) =>
        (this.filtroTema() === 'todos' || t.tema === this.filtroTema()) &&
        (this.filtroEstado() === 'todas' || t.estado === this.filtroEstado())
    )
  );

  puedePublicar = computed(
    () => !!this.nuevoTema() && !!this.nuevoFrente().trim() && !!this.nuevoDorso().trim() && !this.publicando()
  );

  async ngOnInit() {
    try {
      this.tarjetas.set(await this.servicio.listar());
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.cargando.set(false);
    }
  }

  private dialogo = viewChild<ElementRef<HTMLElement>>('dialogo');
  private indiceAmpliada = signal<number | null>(null);
  private focoAnterior: HTMLElement | null = null;
  private injector = inject(Injector);
  private liberarFondo: (() => void) | null = null;

  // Al abrir un dialogo: el fondo queda inerte y quieto y el foco entra en el.
  // Se hace cuando ya esta pintado; con un setTimeout aun no existia.
  private abrirDialogo(dialogo: () => ElementRef<HTMLElement> | undefined) {
    this.focoAnterior = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    afterNextRender(
      () => {
        const elemento = dialogo()?.nativeElement;
        if (!elemento) return;
        this.liberarFondo?.();
        this.liberarFondo = aislarDialogo(elemento.parentElement ?? elemento);
        elemento.focus();
      },
      { injector: this.injector }
    );
  }

  // El fondo se libera antes de devolver el foco: a un elemento inerte no se puede volver
  private cerrarDialogo() {
    this.liberarFondo?.();
    this.liberarFondo = null;
    document.body.style.overflow = '';
    this.focoAnterior?.focus();
  }

  // Si una tarjeta desaparece de la lista, se queda en la última que exista
  posicionAmpliada = computed(() =>
    Math.max(0, Math.min(this.indiceAmpliada() ?? 0, this.visibles().length - 1))
  );

  tarjetaAmpliada = computed(() =>
    this.indiceAmpliada() === null ? null : (this.visibles()[this.posicionAmpliada()] ?? null)
  );

  ampliar(tarjeta: Flashcard) {
    this.indiceAmpliada.set(this.visibles().findIndex((t) => t._id === tarjeta._id));
    this.abrirDialogo(this.dialogo);
  }

  cerrarAmpliada() {
    if (this.indiceAmpliada() === null) return;
    this.indiceAmpliada.set(null);
    this.cerrarDialogo();
  }

  mover(paso: number) {
    const destino = this.posicionAmpliada() + paso;
    const tarjeta = this.visibles()[destino];
    if (!tarjeta) return;

    // Al llegar a una tarjeta se ve siempre su cara de delante
    this.giradas.update((actual) => {
      const nuevo = new Set(actual);
      nuevo.delete(tarjeta._id);
      return nuevo;
    });
    this.indiceAmpliada.set(destino);
  }

  temaEstudio = signal('todos');
  modoEstudio = signal<'hoy' | 'repaso' | null>(null);
  private cola = signal<string[]>([]);
  // Sube en cada turno: asi la misma tarjeta sale siempre por delante si se repite
  turno = signal(0);
  enviandoEstudio = signal(false);
  estudioTerminado = signal(false);
  private totalEstudio = signal(0);
  private falladasEstudio = signal(new Set<string>());

  // Solo se estudia lo que ya ha verificado el profesor
  private estudiables = computed(() =>
    this.tarjetas().filter(
      (t) => t.estado === 'verificada' && (this.temaEstudio() === 'todos' || t.tema === this.temaEstudio())
    )
  );

  // Lo que toca hoy: primero las que no se sabe, luego los repasos y al final las nuevas
  paraHoy = computed(() => {
    const prioridad = (t: Flashcard) => (!t.repaso ? 2 : t.repaso.nivel === 0 ? 0 : 1);
    return this.estudiables()
      .filter((t) => !t.repaso || t.repaso.dias <= 0)
      .sort(
        (a, b) => prioridad(a) - prioridad(b) || (a.repaso?.dias ?? 0) - (b.repaso?.dias ?? 0)
      );
  });

  numNoSabidas = computed(() => this.paraHoy().filter((t) => t.repaso?.nivel === 0).length);
  numRepasos = computed(() => this.paraHoy().filter((t) => (t.repaso?.nivel ?? 0) > 0).length);
  numNuevas = computed(() => this.paraHoy().filter((t) => !t.repaso).length);

  // Las que no tocan hoy: se quedan disponibles para repasarlas cuando quiera
  programadas = computed(() =>
    this.estudiables()
      .filter((t) => t.repaso && t.repaso.dias > 0)
      .sort((a, b) => a.repaso!.dias - b.repaso!.dias)
  );

  tarjetaEstudio = computed(
    () => this.tarjetas().find((t) => t._id === this.cola()[0]) ?? null
  );
  quedanEstudio = computed(() => this.cola().length);
  numFalladasEstudio = computed(() => this.falladasEstudio().size);
  numSabidasEstudio = computed(() => this.totalEstudio() - this.falladasEstudio().size);
  estudioGirada = computed(() => this.giradas().has(this.cola()[0]));

  textoRepaso(tarjeta: Flashcard): string {
    const dias = tarjeta.repaso?.dias ?? 0;
    if (dias <= 0) return 'Te toca hoy';
    return dias === 1 ? 'Repaso mañana' : `Repaso en ${dias} días`;
  }

  empezarEstudio(modo: 'hoy' | 'repaso') {
    const ids = (modo === 'hoy' ? this.paraHoy() : this.programadas()).map((t) => t._id);
    if (!ids.length) return;

    this.error.set('');
    this.cola.set(ids);
    this.totalEstudio.set(ids.length);
    this.falladasEstudio.set(new Set());
    this.estudioTerminado.set(false);
    this.modoEstudio.set(modo);
    this.giradas.update((actual) => new Set([...actual].filter((id) => !ids.includes(id))));
    this.turno.update((n) => n + 1);
    this.abrirDialogo(this.dialogoEstudio);
  }

  private dialogoEstudio = viewChild<ElementRef<HTMLElement>>('dialogoEstudio');

  cerrarEstudio() {
    if (!this.modoEstudio()) return;
    this.modoEstudio.set(null);
    this.cerrarDialogo();
  }

  async responder(sabe: boolean) {
    const tarjeta = this.tarjetaEstudio();
    if (!tarjeta || this.enviandoEstudio() || !this.estudioGirada()) return;

    this.enviandoEstudio.set(true);
    this.error.set('');
    try {
      const actualizada = await this.servicio.repasar(tarjeta._id, sabe ? 'sabida' : 'no-sabida');
      this.tarjetas.update((lista) => lista.map((t) => (t._id === tarjeta._id ? actualizada : t)));

      const resto = this.cola().slice(1);
      if (!sabe) {
        this.falladasEstudio.update((s) => new Set(s).add(tarjeta._id));
        // La fallada vuelve a salir dentro de poco, no al final del todo
        resto.splice(Math.min(3, resto.length), 0, tarjeta._id);
      }

      this.giradas.update((actual) => {
        const nuevo = new Set(actual);
        nuevo.delete(tarjeta._id);
        return nuevo;
      });
      this.cola.set(resto);
      this.turno.update((n) => n + 1);
      if (!resto.length) this.estudioTerminado.set(true);
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.enviandoEstudio.set(false);
    }
  }

  @HostListener('document:keydown', ['$event'])
  alPulsarTecla(evento: KeyboardEvent) {
    if (this.modoEstudio()) {
      if (evento.key === 'Escape') this.cerrarEstudio();
      else if (evento.key === 'ArrowLeft') this.responder(false);
      else if (evento.key === 'ArrowRight') this.responder(true);
      return;
    }

    if (this.indiceAmpliada() === null) return;
    if (evento.key === 'Escape') this.cerrarAmpliada();
    else if (evento.key === 'ArrowRight') this.mover(1);
    else if (evento.key === 'ArrowLeft') this.mover(-1);
  }

  ngOnDestroy() {
    this.liberarFondo?.();
    document.body.style.overflow = '';
  }

  async publicar(evento: Event) {
    evento.preventDefault();
    if (!this.puedePublicar()) return;

    const datos: DatosFlashcard = {
      tema: this.nuevoTema(),
      frente: this.nuevoFrente(),
      dorso: this.nuevoDorso(),
    };

    this.publicando.set(true);
    this.error.set('');
    this.aviso.set('');
    try {
      const creada = await this.servicio.crear(datos);
      this.tarjetas.update((lista) => [creada, ...lista]);
      this.nuevoFrente.set('');
      this.nuevoDorso.set('');
      this.aviso.set(
        creada.estado === 'verificada'
          ? 'Tarjeta publicada.'
          : 'Tarjeta publicada. Saldrá como pendiente hasta que el profesor la revise.'
      );
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.publicando.set(false);
    }
  }

  girar(id: string) {
    this.giradas.update((actual) => {
      const nuevo = new Set(actual);
      if (!nuevo.delete(id)) nuevo.add(id);
      return nuevo;
    });
  }

  // Pulsar el pulgar que ya estaba marcado quita el voto
  votar(tarjeta: Flashcard, voto: 'arriba' | 'abajo') {
    const final: VotoFlashcard = tarjeta.miVoto === voto ? 'ninguno' : voto;
    return this.enTarjeta(tarjeta._id, () => this.servicio.votar(tarjeta._id, final));
  }

  verificar(tarjeta: Flashcard) {
    return this.enTarjeta(tarjeta._id, () => this.servicio.verificar(tarjeta._id));
  }

  async borrar(tarjeta: Flashcard) {
    if (!confirm('¿Borrar esta flashcard? No se puede deshacer.')) return;
    await this.ocupada(tarjeta._id, async () => {
      await this.servicio.borrar(tarjeta._id);
      this.tarjetas.update((lista) => lista.filter((t) => t._id !== tarjeta._id));
    });
  }

  private enTarjeta(id: string, accion: () => Promise<Flashcard>) {
    return this.ocupada(id, async () => {
      const actualizada = await accion();
      this.tarjetas.update((lista) => lista.map((t) => (t._id === id ? actualizada : t)));
    });
  }

  // Bloquea los botones de esa tarjeta mientras dura la peticion
  private async ocupada(id: string, trabajo: () => Promise<void>) {
    if (this.ocupadas().has(id)) return;
    this.ocupadas.update((s) => new Set(s).add(id));
    this.error.set('');
    try {
      await trabajo();
      // Si era la última que dejaban ver los filtros, no queda nada que enseñar
      if (!this.visibles().length) this.cerrarAmpliada();
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.ocupadas.update((s) => {
        const nuevo = new Set(s);
        nuevo.delete(id);
        return nuevo;
      });
    }
  }
}
