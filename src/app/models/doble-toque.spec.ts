import { DobleToque } from './doble-toque';

describe('DobleToque', () => {
  beforeEach(() => jasmine.clock().install());
  afterEach(() => jasmine.clock().uninstall());

  it('el primer toque solo pide confirmar', () => {
    const toque = new DobleToque();
    expect(toque.tocar('a')).toBeFalse();
    expect(toque.pendiente()).toBe('a');
  });

  it('el segundo toque en el mismo boton confirma', () => {
    const toque = new DobleToque();
    toque.tocar('a');
    expect(toque.tocar('a')).toBeTrue();
    expect(toque.pendiente()).toBeNull();
  });

  it('tocar otro boton no confirma el primero', () => {
    const toque = new DobleToque();
    toque.tocar('a');
    expect(toque.tocar('b')).toBeFalse();
    expect(toque.pendiente()).toBe('b');
  });

  it('si se tarda demasiado, se olvida', () => {
    const toque = new DobleToque(4000);
    toque.tocar('a');
    jasmine.clock().tick(4001);
    expect(toque.pendiente()).toBeNull();
    expect(toque.tocar('a')).toBeFalse();
  });

  it('cancelar lo deja como estaba', () => {
    const toque = new DobleToque();
    toque.tocar('a');
    toque.cancelar();
    expect(toque.tocar('a')).toBeFalse();
  });
});
