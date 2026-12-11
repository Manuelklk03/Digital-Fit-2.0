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

contadas=0
excluidas=0
# --numstat da «añadidas<TAB>borradas<TAB>ruta»; en binarios usa «-» y no suman.
while IFS=$'\t' read -r anadidas borradas ruta; do
  [[ "$anadidas" =~ ^[0-9]+$ && "$borradas" =~ ^[0-9]+$ ]] || continue
  if [[ "$ruta" =~ $EXCLUIDOS ]]; then
    excluidas=$((excluidas + anadidas + borradas))
  else
    contadas=$((contadas + anadidas + borradas))
  fi
done < <(git diff --numstat "$BASE"...HEAD)

resumen="Líneas cambiadas sin tests: ${contadas} (límite ${LIMITE}). Líneas de tests, no contadas: ${excluidas}."
echo "$resumen"
if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
  echo "$resumen" >> "$GITHUB_STEP_SUMMARY"
fi

if (( contadas > LIMITE )); then
  echo "::error::La PR cambia ${contadas} líneas sin contar tests y el máximo es ${LIMITE}. Divídela en PR más pequeñas (cada una con al menos 3 commits lógicos)."
  exit 1
fi
