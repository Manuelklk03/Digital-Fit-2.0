#!/usr/bin/env bash
# Prueba tamano-pr.sh en un repositorio temporal. Uso: bash .github/scripts/tamano-pr.test.sh
set -euo pipefail

SCRIPT="$(cd "$(dirname "$0")" && pwd)/tamano-pr.sh"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cd "$TMP"

git init -q -b main
git config user.email "prueba@example.com"
git config user.name "Prueba"
echo base > base.txt
git add . && git commit -q -m "base"

lineas() { seq 1 "$1" | sed 's/^/x /'; }

# Crea una rama con N líneas en un archivo normal y M en un test.
rama() {
  local nombre="$1" normal="$2" test="$3"
  git checkout -q -b "$nombre" main
  mkdir -p Backend/src/main Backend/src/test Frontend/src e2e
  lineas "$normal" > Backend/src/main/Servicio.java
  [[ "$test" -gt 0 ]] && lineas "$test" > Backend/src/test/ServicioTest.java
  git add . && git commit -q -m "cambio"
}

comprobar() {
  local descripcion="$1" esperado="$2" nombre="$3" normal="$4" test="$5"
  rama "$nombre" "$normal" "$test"
  local codigo=0
  bash "$SCRIPT" main 1500 >/dev/null 2>&1 || codigo=$?
  if [[ "$codigo" -ne "$esperado" ]]; then
    echo "FALLA: $descripcion (salida $codigo, esperada $esperado)"
    exit 1
  fi
  echo "ok: $descripcion"
  git checkout -q main
}

comprobar "1500 líneas exactas pasan" 0 limite 1500 0
comprobar "1501 líneas no pasan" 1 excede 1501 0
comprobar "los tests no cuentan" 0 con-tests 100 5000

# Specs, e2e y lockfile tampoco cuentan.
git checkout -q -b otros main
mkdir -p Frontend/src/app e2e/tests
lineas 800 > Frontend/src/app/pantalla.ts
lineas 3000 > Frontend/src/app/pantalla.spec.ts
lineas 3000 > e2e/tests/flujo.spec.ts
lineas 3000 > Frontend/package-lock.json
git add . && git commit -q -m "cambio"
bash "$SCRIPT" main 1500 >/dev/null
echo "ok: specs, e2e y package-lock no cuentan"
git checkout -q main

# Rutas con espacios y caracteres no ASCII: un spec así sigue sin contar.
git checkout -q -b raras main
mkdir -p "Frontend/src/app/ñandú"
lineas 3000 > "Frontend/src/app/ñandú/pantalla con espacio.spec.ts"
lineas 100 > "Frontend/src/app/ñandú/código con espacio.ts"
git add . && git commit -q -m "cambio"
salida="$(bash "$SCRIPT" main 1500)"
[[ "$salida" == *"sin tests: 100 "* ]] || { echo "FALLA: rutas raras ($salida)"; exit 1; }
echo "ok: rutas con espacios y no ASCII"
git checkout -q main

# Un rename de código a tests (o al revés) cuenta; uno entre tests no.
git checkout -q -b renames main
mkdir -p Backend/src/main Backend/src/test
lineas 400 > Backend/src/main/Servicio.java
lineas 400 > Backend/src/test/PruebaA.java
git add . && git commit -q -m "base de renames"
git checkout -q -b renames2
git mv Backend/src/main/Servicio.java Backend/src/test/Servicio.java
echo cambio >> Backend/src/test/Servicio.java
git mv Backend/src/test/PruebaA.java Backend/src/test/PruebaB.java
echo cambio >> Backend/src/test/PruebaB.java
git add . && git commit -q -m "renames"
salida="$(bash "$SCRIPT" renames 1500)"
# Servicio.java pasa de main a test: cuenta (1 línea cambiada). PruebaA -> PruebaB es entre tests: no cuenta.
[[ "$salida" == *"sin tests: 1 "* ]] || { echo "FALLA: renames ($salida)"; exit 1; }
echo "ok: un rename de código a tests cuenta y uno entre tests no"
git checkout -q main

# Si Git no puede calcular el diff, el script falla (no da la PR por buena).
codigo=0
bash "$SCRIPT" rama-que-no-existe 1500 >/dev/null 2>&1 || codigo=$?
[[ "$codigo" -ne 0 ]] || { echo "FALLA: debía fallar con una base inexistente"; exit 1; }
echo "ok: falla si no puede calcular el diff"

# Un límite distinto se respeta.
rama pequeno 50 0
if bash "$SCRIPT" main 10 >/dev/null 2>&1; then
  echo "FALLA: el límite de 10 debía rechazar 50 líneas"
  exit 1
fi
echo "ok: respeta un límite distinto"
echo "Todas las pruebas pasan."
