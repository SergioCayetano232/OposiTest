import { Injectable, inject } from '@angular/core';
import { Pregunta } from '../models/pregunta';
import { PREGUNTAS } from '../data/preguntas';
import { SIMULACRO_EJEMPLO_1 } from '../data/simulacro-ejemplo-1';
import { SIMULACRO_EJEMPLO_2 } from '../data/simulacro-ejemplo-2';
import { PROBLEMAS_MATES } from '../data/problemas-mates';
import { TEST_MIXTO } from '../data/test-mixto';
import { ProgresoService } from './progreso.service';

const CLAVE_PROBLEMAS = 'problemas-mates';
const CLAVE_MIXTO = 'mixto';

const CLAVE_VISTAS = 'oposi-test-vistas';

// 'ia' = generada, 'examen' = de examen oficial
export type Fuente = 'ia' | 'examen';

// Datos que la pantalla necesita para montar un simulacro
export interface ConfigSimulacro {
  preguntas: Pregunta[];
  cantidad: number;
  minutos: number;
  penalizacion: number; // lo que resta cada fallo (0 = no resta)
}

@Injectable({ providedIn: 'root' })
export class PreguntasService {
  private progreso = inject(ProgresoService);

  // Devuelve una copia de la pregunta con las 3 opciones desordenadas
  // y el índice de la correcta recalculado a su nueva posición.
  private barajarOpciones(pregunta: Pregunta): Pregunta {
    if (pregunta.noBarajar) return pregunta;

    // Emparejamos cada opción con si era o no la correcta
    const opcionesConMarca = pregunta.opciones.map((texto, i) => ({
      texto,
      esCorrecta: i === pregunta.correcta,
    }));

    // Barajamos ese array
    opcionesConMarca.sort(() => Math.random() - 0.5);

    // Reconstruimos la pregunta con el nuevo orden
    return {
      ...pregunta,
      opciones: opcionesConMarca.map((o) => o.texto),
      correcta: opcionesConMarca.findIndex((o) => o.esCorrecta),
    };
  }

  // Lee del navegador los ids ya vistos, agrupados por tema
  private getVistas(): Record<string, number[]> {
    try {
      const guardado = localStorage.getItem(CLAVE_VISTAS);
      return guardado ? JSON.parse(guardado) : {};
    } catch {
      return {};
    }
  }

  private guardarVistas(vistas: Record<string, number[]>) {
    localStorage.setItem(CLAVE_VISTAS, JSON.stringify(vistas));
  }

  // Marca como vistas las preguntas de este tema
  private marcarVistas(tema: string, ids: number[]) {
    const vistas = this.getVistas();
    const previas = vistas[tema] ?? [];
    vistas[tema] = [...previas, ...ids];
    this.guardarVistas(vistas);
    // Al servidor solo el bloque que ha cambiado, no todo el historial
    this.progreso.subir({ vistas: { [tema]: vistas[tema] } });
  }

  // Reinicia el ciclo de un tema (olvida lo visto)
  reiniciarVistas(tema: string) {
    const vistas = this.getVistas();
    vistas[tema] = [];
    this.guardarVistas(vistas);
    // El array vacio tambien viaja: asi el reinicio le vale en todos sus equipos
    this.progreso.subir({ vistas: { [tema]: [] } });
  }

  // Mete las vistas que vienen del servidor, uniendolas con las de aqui.
  // Se unen (y no se sustituyen) para no "desver" preguntas que este
  // navegador ya habia sacado y aun no habia podido subir.
  fusionarVistas(delServidor: Record<string, number[]>) {
    const vistas = this.getVistas();

    for (const [clave, ids] of Object.entries(delServidor)) {
      const juntas = new Set([...(vistas[clave] ?? []), ...ids]);
      vistas[clave] = [...juntas];
    }

    this.guardarVistas(vistas);
  }

  // Al cerrar sesion, para que el siguiente alumno de este equipo empiece limpio
  limpiarVistas() {
    localStorage.removeItem(CLAVE_VISTAS);
  }

  getTodas(): Pregunta[] {
    return PREGUNTAS;
  }

  getPorTema(tema: string): Pregunta[] {
    return PREGUNTAS.filter((p) => p.tema === tema);
  }

  contarPorTema(tema: string): number {
    return this.getPorTema(tema).length;
  }

  // Igual que getPorTema pero acotando también por origen
  getPorTemaYFuente(tema: string, fuente: Fuente): Pregunta[] {
    return PREGUNTAS.filter((p) => p.tema === tema && p.fuente === fuente);
  }

  contarPorTemaYFuente(tema: string, fuente: Fuente): number {
    return this.getPorTemaYFuente(tema, fuente).length;
  }

  // Preguntas de una etiqueta concreta (p. ej. 'igualdad' para el Plan de Igualdad)
  // El test 'igualdad' es el del III Plan: une las 32 oficiales y las 18 con etiqueta 'iii-plan'.
  getPorEtiqueta(etiqueta: string): Pregunta[] {
    return PREGUNTAS.filter(
      (p) => p.etiqueta === etiqueta || (etiqueta === 'igualdad' && p.etiqueta === 'iii-plan')
    );
  }

  contarPorEtiqueta(etiqueta: string): number {
    return this.getPorEtiqueta(etiqueta).length;
  }

  // Devuelve preguntas priorizando las no vistas; si quedan pocas, reinicia el ciclo.
  // Si se pasa fuente, filtra por ella y lleva su propio ciclo de "vistas".
  getAleatorias(tema: string, cantidad: number, fuente?: Fuente): Pregunta[] {
    const todas = fuente ? this.getPorTemaYFuente(tema, fuente) : this.getPorTema(tema);
    const clave = fuente ? `${tema}-${fuente}` : tema;
    return this.elegirConMemoria(todas, cantidad, clave);
  }

  // Igual que getAleatorias pero para un bloque por etiqueta (Plan de Igualdad, etc.)
  getAleatoriasPorEtiqueta(etiqueta: string, cantidad: number): Pregunta[] {
    return this.elegirConMemoria(this.getPorEtiqueta(etiqueta), cantidad, `etq-${etiqueta}`);
  }

  // Núcleo común: elige "cantidad" preguntas de un conjunto, recordando las vistas
  // bajo "clave" y reiniciando el ciclo cuando ya casi no quedan sin ver.
  private elegirConMemoria(todas: Pregunta[], cantidad: number, clave: string): Pregunta[] {
    const vistas = this.getVistas()[clave] ?? [];
    const sinVer = todas
      .filter((p) => !vistas.includes(p.id))
      .sort(() => Math.random() - 0.5);
    let elegidas = sinVer.slice(0, cantidad);

    if (elegidas.length === cantidad) {
      this.marcarVistas(
        clave,
        elegidas.map((p) => p.id)
      );
    } else {
      // No llegan las que quedan sin ver: salen todas y el ciclo vuelve a empezar
      // completando con otras, para no perder las que faltaban por ver.
      this.reiniciarVistas(clave);
      const relleno = todas
        .filter((p) => !elegidas.includes(p))
        .sort(() => Math.random() - 0.5)
        .slice(0, cantidad - elegidas.length);
      this.marcarVistas(
        clave,
        relleno.map((p) => p.id)
      );
      elegidas = [...elegidas, ...relleno].sort(() => Math.random() - 0.5);
    }

    return elegidas.map((p) => this.barajarOpciones(p));
  }

  // Problemas de matemáticas: su propio banco y su propio ciclo de "vistas"
  getProblemasMates(cantidad: number): Pregunta[] {
    return this.elegirConMemoria(PROBLEMAS_MATES, cantidad, CLAVE_PROBLEMAS);
  }

  contarProblemasMates(): number {
    return PROBLEMAS_MATES.length;
  }

  sinVerProblemasMates(): number {
    return this.contarSinVer(PROBLEMAS_MATES, CLAVE_PROBLEMAS);
  }

  // Test mixto: su propio banco y su propio ciclo de "vistas"
  getTestMixto(cantidad: number): Pregunta[] {
    return this.elegirConMemoria(TEST_MIXTO, cantidad, CLAVE_MIXTO);
  }

  contarTestMixto(): number {
    return TEST_MIXTO.length;
  }

  sinVerTestMixto(): number {
    return this.contarSinVer(TEST_MIXTO, CLAVE_MIXTO);
  }

  // Cuántas preguntas de un bloque le quedan sin ver al alumno en este ciclo
  sinVerPorTema(tema: string, fuente?: Fuente): number {
    const todas = fuente ? this.getPorTemaYFuente(tema, fuente) : this.getPorTema(tema);
    return this.contarSinVer(todas, fuente ? `${tema}-${fuente}` : tema);
  }

  sinVerPorEtiqueta(etiqueta: string): number {
    return this.contarSinVer(this.getPorEtiqueta(etiqueta), `etq-${etiqueta}`);
  }

  private contarSinVer(todas: Pregunta[], clave: string): number {
    const vistas = this.getVistas()[clave] ?? [];
    return todas.filter((p) => !vistas.includes(p.id)).length;
  }

  // baraja todo el banco y devuelve "cantidad" preguntas
  getSimulacro(cantidad: number): Pregunta[] {
    const copia = [...PREGUNTAS];
    copia.sort(() => Math.random() - 0.5);
    return copia.slice(0, cantidad).map((p) => this.barajarOpciones(p));
  }

  // Simulacro de práctica: mezcla de todos los temas, da igual el origen
  getSimulacroPractica(cantidad = 50): ConfigSimulacro {
    return {
      preguntas: this.getSimulacro(cantidad),
      cantidad,
      minutos: 60,
      penalizacion: 1 / 3,
    };
  }

  // Simulacro de ejemplo 1: orden fijo, como el examen; solo se barajan las opciones
  getSimulacroEjemplo1(): ConfigSimulacro {
    return {
      preguntas: SIMULACRO_EJEMPLO_1.map((p) => this.barajarOpciones(p)),
      cantidad: SIMULACRO_EJEMPLO_1.length,
      minutos: 18,
      penalizacion: 1 / 3,
    };
  }

  // Simulacro de ejemplo 2: orden fijo y examen rápido; solo se barajan las opciones
  getSimulacroEjemplo2(): ConfigSimulacro {
    return {
      preguntas: SIMULACRO_EJEMPLO_2.map((p) => this.barajarOpciones(p)),
      cantidad: SIMULACRO_EJEMPLO_2.length,
      minutos: 9,
      penalizacion: 1 / 3,
    };
  }

  // Simulacro de examen real: solo preguntas de examen, 100 preguntas y 1 h 30 min
  getSimulacroExamen(): ConfigSimulacro {
    const soloExamen = PREGUNTAS.filter((p) => p.fuente === 'examen');
    const barajadas = [...soloExamen].sort(() => Math.random() - 0.5);
    // cogemos hasta 100; de momento habrá menos hasta que metamos las de examen
    const elegidas = barajadas.slice(0, 100).map((p) => this.barajarOpciones(p));
    return {
      preguntas: elegidas,
      cantidad: 100,
      minutos: 90,
      penalizacion: 1 / 3,
    };
  }
}
