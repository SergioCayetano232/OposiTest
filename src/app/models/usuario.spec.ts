import { Alumno, generarPassword, revisarCambiosAlumno } from './usuario';

const alumno: Alumno = {
  _id: '1',
  email: 'ana@example.com',
  nombre: 'Ana Ruiz',
  dni: '***12345A',
  rol: 'alumno',
  verificado: true,
  fechaCreacion: '2026-12-01',
};

const sinTocar = { nombre: 'Ana Ruiz', dni: '***12345A', password: '' };

describe('revisarCambiosAlumno', () => {
  it('sin tocar nada no hay cambios ni errores', () => {
    expect(revisarCambiosAlumno(alumno, sinTocar)).toEqual({ cambios: {}, errores: {} });
  });

  it('solo manda lo que cambia, ya limpio', () => {
    const { cambios } = revisarCambiosAlumno(alumno, {
      nombre: '  Ana Ruiz Gil ',
      dni: '***12345a',
      password: '',
    });
    expect(cambios).toEqual({ nombre: 'Ana Ruiz Gil' });
  });

  it('el DNI vacio vale para quitarlo', () => {
    const { cambios, errores } = revisarCambiosAlumno(alumno, { ...sinTocar, dni: '' });
    expect(errores).toEqual({});
    expect(cambios).toEqual({ dni: '' });
  });

  it('rechaza un DNI sin tapar', () => {
    const { errores } = revisarCambiosAlumno(alumno, { ...sinTocar, dni: '12345678A' });
    expect(errores.dni).toContain('***12345X');
  });

  it('rechaza un nombre de mas de 80 caracteres', () => {
    const { errores } = revisarCambiosAlumno(alumno, { ...sinTocar, nombre: 'a'.repeat(81) });
    expect(errores.nombre).toBeDefined();
  });

  it('pide letra y numero en la contraseña nueva', () => {
    expect(revisarCambiosAlumno(alumno, { ...sinTocar, password: 'abcdefgh' }).errores.password)
      .toBeDefined();
    expect(revisarCambiosAlumno(alumno, { ...sinTocar, password: 'abc123' }).errores.password)
      .toBeDefined();
    expect(revisarCambiosAlumno(alumno, { ...sinTocar, password: 'abcdef23' }).cambios)
      .toEqual({ password: 'abcdef23' });
  });

  it('rechaza una contraseña de mas de 72 caracteres', () => {
    const larga = 'a1'.repeat(37);
    expect(revisarCambiosAlumno(alumno, { ...sinTocar, password: larga }).errores.password)
      .toContain('72');
  });
});

describe('generarPassword', () => {
  it('cumple las reglas de la API', () => {
    for (let i = 0; i < 20; i++) {
      const clave = generarPassword();
      expect(revisarCambiosAlumno(alumno, { ...sinTocar, password: clave }).errores).toEqual({});
    }
  });
});
