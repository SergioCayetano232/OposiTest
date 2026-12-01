import { signal } from '@angular/core';

// Para botones que borran algo: el primer toque solo pide confirmarlo y el
// segundo lo hace. Si el segundo no llega en unos segundos, se olvida.
export class DobleToque {
  readonly pendiente = signal<string | null>(null);
  private espera: ReturnType<typeof setTimeout> | null = null;

  constructor(private milisegundos = 4000) {}

  // Devuelve true cuando este toque es el que confirma
  tocar(clave: string): boolean {
    if (this.pendiente() === clave) {
      this.cancelar();
      return true;
    }
    this.cancelar();
    this.pendiente.set(clave);
    this.espera = setTimeout(() => this.pendiente.set(null), this.milisegundos);
    return false;
  }

  cancelar(): void {
    if (this.espera) clearTimeout(this.espera);
    this.espera = null;
    this.pendiente.set(null);
  }
}
