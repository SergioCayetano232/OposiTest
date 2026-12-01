import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  inject,
  viewChild,
} from '@angular/core';
import {
  LucideArrowLeft,
  LucideCheck,
  LucideChevronDown,
  LucideFileText,
  LucideLightbulb,
  LucideMinus,
  LucideScrollText,
  LucideTimer,
  LucideX,
} from '@lucide/angular';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Pregunta } from '../../models/pregunta';
import { formatearNota } from '../../models/intento';
import { Fuente, PreguntasService } from '../../services/preguntas.service';
import { EstadisticasService } from '../../services/estadisticas.service';
import { ConAvisoAlSalir, testAMedias } from '../../services/salida.guard';
import { CONSTITUCION } from '../../data/constitucion';
import { TEXTOS_LECTURA } from '../../data/textos-lectura';
import { TEMAS_DUDA } from '../../models/duda';

// Cuántas preguntas se proponen al entrar en un bloque y tope de la barra
const CANTIDAD_INICIAL = 20;
const CANTIDAD_MAXIMA = 100;

// Cómo le fue al alumno en una pregunta
export type EstadoRespuesta = 'acierto' | 'fallo' | 'blanco';

// Una pregunta del test tal y como se enseña en el repaso del final
export interface RepasoPregunta {
  pregunta: Pregunta;
  marcada: number | null; // null = la dejó en blanco
  estado: EstadoRespuesta;
  numero: number; // su posición en el test (1, 2, 3...)
}

@Component({
  selector: 'app-test',
  imports: [
    RouterLink,
    NgTemplateOutlet,
    LucideArrowLeft,
    LucideTimer,
    LucideScrollText,
    LucideFileText,
    LucideCheck,
    LucideX,
    LucideMinus,
    LucideChevronDown,
    LucideLightbulb,
  ],
  templateUrl: './test.html',
  styleUrl: './test.css',
})
export class Test implements OnDestroy, ConAvisoAlSalir {
  readonly formatearNota = formatearNota;
  private ruta = inject(ActivatedRoute);
  private preguntasService = inject(PreguntasService);
  private estadisticasService = inject(EstadisticasService);

  tema = this.ruta.snapshot.paramMap.get('tema') ?? '';
  // fuente puede venir o no (los simulacros no la traen)
  fuente = (this.ruta.snapshot.paramMap.get('fuente') as Fuente | null) ?? null;

  // simulacros: práctica (mezcla), examen real (solo preguntas de examen) y modelos cerrados
  esProblemas = this.tema === 'problemas-mates';
  esMixto = this.tema === 'mixto';
  esEjemplo1 = this.tema === 'ejemplo-1';
  esEjemplo2 = this.tema === 'ejemplo-2';
  esModeloCerrado = this.esEjemplo1 || this.esEjemplo2;
  esSimulacro = this.tema === 'simulacro' || this.tema === 'examen' || this.esModeloCerrado;

  // minutos del simulacro (los tests normales no llevan reloj)
  private minutosSimulacro = 60;

  // Los tests por bloque empiezan eligiendo cuántas preguntas; los simulacros, no
  eligiendo = !this.esSimulacro;
  cantidad = Math.min(CANTIDAD_INICIAL, this.maximoPreguntas);
  minutos = 0; // 0 = sin límite de tiempo
  readonly tiemposRapidos = [0, 10, 20, 30, 60];

  // En Problemas el tiempo se elige por problema (0 = sin límite)
  minutosPorProblema = 2;
  readonly tiemposPorProblema = [0, 1, 2, 3];

  preguntas: Pregunta[] = this.esSimulacro ? this.cargarPreguntas() : [];

  segundos = this.minutosSimulacro * 60;
  private reloj: ReturnType<typeof setInterval> | null = null;

  constructor() {
    if (this.esSimulacro) this.arrancarReloj();
  }

  private cargarPreguntas(): Pregunta[] {
    if (this.tema === 'examen') {
      const config = this.preguntasService.getSimulacroExamen();
      this.minutosSimulacro = config.minutos;
      return config.preguntas;
    }
    if (this.tema === 'simulacro') {
      const config = this.preguntasService.getSimulacroPractica();
      this.minutosSimulacro = config.minutos;
      return config.preguntas;
    }
    if (this.esModeloCerrado) {
      const config = this.esEjemplo1
        ? this.preguntasService.getSimulacroEjemplo1()
        : this.preguntasService.getSimulacroEjemplo2();
      this.minutosSimulacro = config.minutos;
      return config.preguntas;
    }
    if (this.esProblemas) return this.preguntasService.getProblemasMates(this.cantidad);
    if (this.esMixto) return this.preguntasService.getTestMixto(this.cantidad);
    if (this.etiquetaBloque) {
      return this.preguntasService.getAleatoriasPorEtiqueta(this.etiquetaBloque, this.cantidad);
    }
    // test normal: por tema, y por fuente si viene en la ruta
    return this.preguntasService.getAleatorias(this.tema, this.cantidad, this.fuente ?? undefined);
  }

  // Los bloques de Igualdad van por etiqueta en vez de por tema
  private get etiquetaBloque(): string | null {
    if (this.tema === 'igualdad') return 'igualdad';
    if (this.tema === 'igualdad-iv') return 'iv-plan';
    return null;
  }

  get nombreBloque(): string {
    if (this.esProblemas) return 'Problemas de matemáticas';
    if (this.esMixto) return 'Test mixto de ejemplo';
    if (this.tema === 'igualdad') return 'III Plan de Igualdad';
    if (this.tema === 'igualdad-iv') return 'IV Plan de Igualdad';
    return TEMAS_DUDA.find((t) => t.id === this.tema)?.nombre ?? this.tema;
  }

  get totalBanco(): number {
    if (this.esProblemas) return this.preguntasService.contarProblemasMates();
    if (this.esMixto) return this.preguntasService.contarTestMixto();
    if (this.etiquetaBloque) return this.preguntasService.contarPorEtiqueta(this.etiquetaBloque);
    return this.fuente
      ? this.preguntasService.contarPorTemaYFuente(this.tema, this.fuente)
      : this.preguntasService.contarPorTema(this.tema);
  }

  get sinVer(): number {
    if (this.esProblemas) return this.preguntasService.sinVerProblemasMates();
    if (this.esMixto) return this.preguntasService.sinVerTestMixto();
    if (this.etiquetaBloque) return this.preguntasService.sinVerPorEtiqueta(this.etiquetaBloque);
    return this.preguntasService.sinVerPorTema(this.tema, this.fuente ?? undefined);
  }

  get maximoPreguntas(): number {
    return Math.min(CANTIDAD_MAXIMA, this.totalBanco);
  }

  get cantidadesRapidas(): number[] {
    return [5, 10, 20, 30, 50].filter((c) => c <= this.maximoPreguntas);
  }

  empezar() {
    this.preguntas = this.cargarPreguntas();
    this.respuestas = this.preguntas.map(() => null);
    this.indice = 0;
    this.terminado = false;
    this.eligiendo = false;
    this.pararReloj();
    if (this.conReloj) {
      this.segundos = this.minutosTest * 60;
      this.arrancarReloj();
    }
  }

  // Minutos elegidos para este test; en Problemas salen de multiplicar por problema
  get minutosTest(): number {
    return this.esProblemas ? this.cantidad * this.minutosPorProblema : this.minutos;
  }

  // Los simulacros siempre llevan reloj; los tests, si el alumno ha puesto tiempo
  get conReloj(): boolean {
    return this.esSimulacro || this.minutosTest > 0;
  }

  // El aviso de que se acaba: 5 minutos en simulacro, y proporcional en un test corto
  get tiempoApurado(): boolean {
    const umbral = this.esSimulacro ? 300 : Math.min(300, this.minutosTest * 12);
    return this.segundos < umbral;
  }

  elegirOtraCantidad() {
    this.terminado = false;
    this.eligiendo = true;
  }

  // Clave con la que se guardan las estadísticas (distingue cada sección)
  private get claveStats(): string {
    if (this.tema === 'igualdad') return 'igualdad';
    return this.fuente ? `${this.tema}-${this.fuente}` : this.tema;
  }

  indice = 0;

  // opción elegida por pregunta, null = en blanco
  respuestas: (number | null)[] = this.preguntas.map(() => null);

  terminado = false;

  get preguntaActual(): Pregunta {
    return this.preguntas[this.indice];
  }

  // texto de la Constitución para las preguntas de comprensión lectora
  textoConstitucion = CONSTITUCION;
  // panel del texto abierto/cerrado (vale para Constitución y textos de lectura)
  verConstitucion = false;

  get esConstitucion(): boolean {
    return this.preguntaActual?.etiqueta === 'constitucion';
  }

  // ¿la pregunta actual es de comprensión lectora con texto adjunto?
  // Se marcan con etiqueta 'lectura:clave' (p. ej. 'lectura:boby').
  get esLectura(): boolean {
    return this.preguntaActual?.etiqueta?.startsWith('lectura:') ?? false;
  }

  get textoLectura(): string {
    const etiqueta = this.preguntaActual?.etiqueta ?? '';
    if (!etiqueta.startsWith('lectura:')) return '';
    const clave = etiqueta.slice('lectura:'.length);
    return TEXTOS_LECTURA[clave] ?? '';
  }

  get esUltima(): boolean {
    return this.indice === this.preguntas.length - 1;
  }

  get respondidas(): number {
    return this.respuestas.filter((r) => r !== null).length;
  }

  // El guard de la ruta espera a lo que se conteste en el aviso
  private avisoSalida = viewChild<ElementRef<HTMLDialogElement>>('avisoSalida');
  private seguirTest = viewChild<ElementRef<HTMLButtonElement>>('seguirTest');
  private responderAviso: ((salir: boolean) => void) | null = null;

  confirmarSalida(): boolean | Promise<boolean> {
    if (!testAMedias(this)) return true;
    this.avisoSalida()?.nativeElement.showModal();
    // El foco a lo que no pierde nada; showModal lo pondría en «Salir sin corregir»
    this.seguirTest()?.nativeElement.focus();
    return new Promise((resolve) => (this.responderAviso = resolve));
  }

  cerrarAviso(salir: boolean) {
    this.avisoSalida()?.nativeElement.close();
    this.responderAviso?.(salir);
    this.responderAviso = null;
  }

  // Recargar o cerrar la pestaña no pasa por el router: ahi solo vale el aviso del navegador
  @HostListener('window:beforeunload', ['$event'])
  alCerrarPestana(evento: BeforeUnloadEvent) {
    if (testAMedias(this)) evento.preventDefault();
  }

  seleccionar(opcion: number) {
    // repetir clic en la misma opción la desmarca
    this.respuestas[this.indice] =
      this.respuestas[this.indice] === opcion ? null : opcion;
  }

  siguiente() {
    this.moverA(this.esUltima ? this.indice : this.indice + 1);
  }

  anterior() {
    this.moverA(this.indice > 0 ? this.indice - 1 : this.indice);
  }

  // Si la siguiente usa el mismo texto se deja abierto; si no, se cierra
  private moverA(destino: number) {
    const etiqueta = this.preguntaActual?.etiqueta;
    this.indice = destino;
    if (this.preguntaActual?.etiqueta !== etiqueta) this.verConstitucion = false;
  }

  letra(i: number): string {
    return ['a', 'b', 'c'][i];
  }

  corregir() {
    if (this.terminado) return;
    this.pararReloj();
    this.terminado = true;
    this.estadisticasService.guardar({
      tema: this.claveStats,
      fecha: new Date().toISOString(),
      aciertos: this.aciertos,
      fallos: this.fallos,
      enBlanco: this.enBlanco,
      nota: this.nota,
    });
  }

  // nuevo intento con otras preguntas barajadas
  repetir() {
    this.preguntas = this.cargarPreguntas();
    this.respuestas = this.preguntas.map(() => null);
    this.indice = 0;
    this.terminado = false;
    if (this.conReloj) {
      this.segundos = (this.esSimulacro ? this.minutosSimulacro : this.minutosTest) * 60;
      this.arrancarReloj();
    }
  }

  get aciertos(): number {
    return this.preguntas.filter((p, i) => this.respuestas[i] === p.correcta).length;
  }

  get fallos(): number {
    return this.preguntas.filter(
      (p, i) => this.respuestas[i] !== null && this.respuestas[i] !== p.correcta
    ).length;
  }

  get enBlanco(): number {
    return this.respuestas.filter((r) => r === null).length;
  }

  // como en el examen: acierto 1, fallo -1/3, blanco 0
  get puntos(): number {
    return Math.round((this.aciertos - this.fallos / 3) * 100) / 100;
  }

  get nota(): number {
    const sobre10 = (this.puntos / this.preguntas.length) * 10;
    return Math.max(0, Math.round(sobre10 * 100) / 100);
  }

  get falladas(): { pregunta: Pregunta; marcada: number }[] {
    return this.preguntas
      .map((pregunta, i) => ({ pregunta, marcada: this.respuestas[i] }))
      .filter((f) => f.marcada !== null && f.marcada !== f.pregunta.correcta)
      .map((f) => ({ pregunta: f.pregunta, marcada: f.marcada as number }));
  }

  // Los alumnos pedían poder repasar tambien las que acertaron, no solo las
  // falladas: ver la explicacion de una que se acerto ayuda a fijarla, y en
  // las de en blanco es donde mas falta hace.

  filtroRepaso: EstadoRespuesta | 'todas' = 'todas';

  // Las acertadas empiezan plegadas para que la lista no sea eterna; el alumno
  // abre la que quiera. Guardamos los ids de las que ha desplegado.
  private desplegadas = new Set<number>();

  // Cada pregunta del test con cómo le fue y qué marcó (null = en blanco)
  get repaso(): RepasoPregunta[] {
    return this.preguntas.map((pregunta, i) => {
      const marcada = this.respuestas[i];
      const estado: EstadoRespuesta =
        marcada === null ? 'blanco' : marcada === pregunta.correcta ? 'acierto' : 'fallo';
      return { pregunta, marcada, estado, numero: i + 1 };
    });
  }

  get repasoFiltrado(): RepasoPregunta[] {
    const todas = this.repaso;
    return this.filtroRepaso === 'todas'
      ? todas
      : todas.filter((r) => r.estado === this.filtroRepaso);
  }

  cambiarFiltro(filtro: EstadoRespuesta | 'todas') {
    this.filtroRepaso = filtro;
  }

  // Las falladas y las de en blanco salen siempre abiertas: son las que hay
  // que mirar. Las acertadas, solo si el alumno las despliega.
  estaDesplegada(item: RepasoPregunta): boolean {
    return item.estado !== 'acierto' || this.desplegadas.has(item.pregunta.id);
  }

  alternarDetalle(item: RepasoPregunta) {
    // En falladas y en blanco no hay nada que plegar: ya están abiertas
    if (item.estado !== 'acierto') return;

    if (this.desplegadas.has(item.pregunta.id)) {
      this.desplegadas.delete(item.pregunta.id);
    } else {
      this.desplegadas.add(item.pregunta.id);
    }
  }

  // Etiqueta de la esquina de cada tarjeta
  etiquetaEstado(estado: EstadoRespuesta): string {
    if (estado === 'acierto') return 'Acertada';
    if (estado === 'fallo') return 'Fallada';
    return 'En blanco';
  }

  private arrancarReloj() {
    this.reloj = setInterval(() => {
      this.segundos--;
      if (this.segundos <= 0) this.corregir();
    }, 1000);
  }

  private pararReloj() {
    if (this.reloj) {
      clearInterval(this.reloj);
      this.reloj = null;
    }
  }

  ngOnDestroy() {
    this.pararReloj();
  }

  get tiempo(): string {
    const m = Math.floor(this.segundos / 60);
    const s = this.segundos % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }
}
