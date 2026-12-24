export interface Turnstile {
  render(destino: HTMLElement, opciones: Record<string, unknown>): string;
  reset(id: string): void;
  remove(id: string): void;
}

const URL_GUION = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

const ventana = () => window as unknown as { turnstile?: Turnstile };

/** Carga el guion de Cloudflare solo cuando hace falta. */
export function cargarTurnstile(documento: Document): Promise<Turnstile> {
  const listo = ventana().turnstile;
  if (listo) return Promise.resolve(listo);
  return new Promise((resolver, rechazar) => {
    const guion = documento.createElement('script');
    guion.src = URL_GUION;
    guion.async = true;
    guion.onload = () => resolver(ventana().turnstile!);
    guion.onerror = () => {
      guion.remove();
      rechazar(new Error('turnstile'));
    };
    documento.head.appendChild(guion);
  });
}

/** Pinta el widget y avisa del token; `reiniciar` pide uno nuevo, porque cada token vale una vez. */
export async function pintarCaptcha(
  documento: Document,
  caja: HTMLElement,
  clave: string,
  idioma: string,
  alToken: (token: string) => void,
): Promise<{ reiniciar: () => void; quitar: () => void }> {
  const turnstile = await cargarTurnstile(documento);
  const id = turnstile.render(caja, {
    sitekey: clave,
    language: idioma,
    callback: alToken,
    'expired-callback': () => alToken(''),
  });
  return {
    reiniciar: () => {
      alToken('');
      turnstile.reset(id);
    },
    quitar: () => turnstile.remove(id),
  };
}
