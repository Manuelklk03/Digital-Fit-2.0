import { activarCursorRaton } from './cursor-raton';

describe('activarCursorRaton', () => {
  let retirar: () => void;
  let caja: HTMLDivElement;
  const raiz = document.documentElement;
  const raton = (
    tipo: string,
    button: number,
    clientY = 0,
    destino: Element = caja,
  ): MouseEvent => {
    const e = new MouseEvent(tipo, { button, clientY, bubbles: true, cancelable: true });
    destino.dispatchEvent(e);
    return e;
  };

  beforeEach(() => {
    caja = document.body.appendChild(document.createElement('div'));
    caja.style.overflowY = 'auto';
    caja.innerHTML = '<button type="button">pulsar</button><a href="/x">enlace</a>';
    Object.defineProperty(caja, 'scrollHeight', { value: 1000 });
    Object.defineProperty(caja, 'clientHeight', { value: 100 });
    retirar = activarCursorRaton(document);
  });

  afterEach(() => {
    retirar();
    caja.remove();
  });

  it('la rueda pulsada activa el desplazamiento y marca la dirección', async () => {
    expect(raton('mousedown', 1, 100).defaultPrevented).toBe(true);
    expect(raiz.dataset['desplazando']).toBe('');

    raton('mousemove', 0, 300);
    await new Promise((r) => requestAnimationFrame(r));
    await new Promise((r) => requestAnimationFrame(r));

    expect(raiz.dataset['desplazando']).toBe('abajo');
    expect(caja.scrollTop).toBeGreaterThan(0);

    raton('mouseup', 1, 300);
    expect(raiz.dataset['desplazando']).toBeUndefined();
  });

  it('un toque sin mover lo deja activado y el clic que lo detiene no pulsa nada', () => {
    const boton = caja.querySelector('button')!;
    const pulsado = vi.fn();
    boton.addEventListener('click', pulsado);
    raton('mousedown', 1);
    raton('mouseup', 1);
    expect(raiz.dataset['desplazando']).toBe('');

    raton('mousedown', 0, 0, boton);
    raton('click', 0, 0, boton);
    expect(raiz.dataset['desplazando']).toBeUndefined();
    expect(pulsado).not.toHaveBeenCalled();

    raton('click', 0, 0, boton);
    expect(pulsado).toHaveBeenCalledTimes(1);
  });

  it('respeta la rueda sobre los enlaces', () => {
    expect(raton('mousedown', 1, 0, caja.querySelector('a')!).defaultPrevented).toBe(false);
    expect(raiz.dataset['desplazando']).toBeUndefined();
  });

  it('marca el clic derecho mientras está pulsado sin anular el menú del navegador', () => {
    expect(raton('mousedown', 2).defaultPrevented).toBe(false);
    expect(raiz.dataset['menu']).toBe('');
    raton('mouseup', 2);
    expect(raiz.dataset['menu']).toBeUndefined();
  });
});
