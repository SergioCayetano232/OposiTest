import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      // la cabecera y el pie tiran de la sesion (HttpClient) y de enlaces del router
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('se crea', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('pinta la cabecera, el contenido y el pie', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const pagina = fixture.nativeElement as HTMLElement;
    expect(pagina.querySelector('app-cabecera')).toBeTruthy();
    expect(pagina.querySelector('main#contenido')).toBeTruthy();
    expect(pagina.querySelector('app-pie')).toBeTruthy();
  });

  it('lo primero que encuentra el tabulador es el salto al contenido', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const pagina = fixture.nativeElement as HTMLElement;
    expect(pagina.querySelector('a')?.textContent).toContain('Saltar al contenido');
  });
});
