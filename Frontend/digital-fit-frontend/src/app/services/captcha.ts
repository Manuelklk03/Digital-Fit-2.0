export interface Reto {
  reto: string;
  firma: string;
  bits: number;
  /** Clave pública de Cloudflare Turnstile, si el servidor la tiene configurada. */
  turnstile?: string | null;
  correo?: boolean;
}

/** Busca el número que pide el reto anti-robots. Tarda menos de unos segundos en un móvil. */
export async function resolverReto({ reto, firma, bits }: Reto): Promise<string> {
  const codificador = new TextEncoder();
  for (let n = 0; ; n++) {
    const huella = await crypto.subtle.digest('SHA-256', codificador.encode(`${reto}:${n}`));
    if (cerosIniciales(new Uint8Array(huella)) >= bits) {
      return `${reto}:${firma}:${n}`;
    }
  }
}

export function cerosIniciales(octetos: Uint8Array): number {
  let ceros = 0;
  for (const octeto of octetos) {
    if (octeto !== 0) return ceros + Math.clz32(octeto) - 24;
    ceros += 8;
  }
  return ceros;
}
