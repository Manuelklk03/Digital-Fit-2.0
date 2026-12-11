#!/usr/bin/env bash
# Cuenta las líneas que cambia una PR (añadidas + borradas) sin contar tests,
# y falla si superan el límite.
#
# Uso: .github/scripts/tamano-pr.sh <rama-base> [límite]
#   <rama-base>  referencia con la que comparar, p. ej. origin/main
#   [límite]     máximo de líneas (1500 por defecto)
#
# Compara con el ancestro común (tres puntos): solo cuenta lo que añade la PR,
# no lo que haya llegado a la rama base después.
set -euo pipefail

BASE="${1:?Falta la rama base (p. ej. origin/main)}"
LIMITE="${2:-1500}"

# Lo que no cuenta: tests del backend, specs del frontend, E2E y el lockfile
# (lo genera npm y no se revisa a mano).
EXCLUIDOS='(^|/)src/test/|\.spec\.ts$|(^|/)e2e/|(^|/)package-lock\.json$'

# Si Git falla (rama base inexistente, historial incompleto) el script falla:
# nunca debe dar por buena una PR cuyo tamaño no ha podido calcular.
numstat="$(git diff --numstat -z "$BASE"...HEAD | tr '\0' '\n')" || {
  echo "::error::No se pudo calcular el diff contra ${BASE}."
  exit 2
}

contadas=0
excluidas=0
# Con -z, Git no entrecomilla las rutas y separa los registros con NUL (aquí, con salto de
# línea: una ruta con salto de línea es un caso que no admitimos). Un registro es
# «añadidas<TAB>borradas<TAB>ruta»; en un rename la ruta va vacía y siguen origen y destino.
# En binarios usa «-» y no suman líneas.
while IFS=$'\t' read -r anadidas borradas ruta; do
  [[ "$anadidas" =~ ^[0-9]+$ && "$borradas" =~ ^[0-9]+$ ]] || continue
  excluida=0
  if [[ -z "$ruta" ]]; then
    # Rename o copia: las dos rutas siguientes son origen y destino.
    IFS= read -r origen
    IFS= read -r destino
    # Solo es «de tests» si ambos lados lo son; si no, cuenta (un test que pasa a código, o al revés).
    if [[ "$origen" =~ $EXCLUIDOS && "$destino" =~ $EXCLUIDOS ]]; then excluida=1; fi
  elif [[ "$ruta" =~ $EXCLUIDOS ]]; then
    excluida=1
  fi
  if (( excluida )); then
    excluidas=$((excluidas + anadidas + borradas))
  else
    contadas=$((contadas + anadidas + borradas))
  fi
done <<< "$numstat"

resumen="Líneas cambiadas sin tests: ${contadas} (límite ${LIMITE}). Líneas de tests, no contadas: ${excluidas}."
echo "$resumen"
if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
  echo "$resumen" >> "$GITHUB_STEP_SUMMARY"
fi

if (( contadas > LIMITE )); then
  echo "::error::La PR cambia ${contadas} líneas sin contar tests y el máximo es ${LIMITE}. Divídela en PR más pequeñas (cada una con al menos 3 commits lógicos)."
  exit 1
fi
