#!/usr/bin/env bash

set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
WEB_DIR="$ROOT_DIR/web"
RUNTIME_DIR="$ROOT_DIR/.fullhouse/e2e"
API_PORT=3100
WEB_PORT=3101
COMPOSE=(docker compose --project-name fullhouse-e2e -f "$ROOT_DIR/compose-e2e.yml")
API_PID=""
WEB_PID=""

# WSL does not pass Linux environment variables to Windows executables unless WSLENV lists them.
if [[ -r /proc/version ]] && grep -qi microsoft /proc/version; then
    for variable in E2E_TEST_DATABASE API_URL NEXT_TELEMETRY_DISABLED CYPRESS_BASE_URL; do
        case ":${WSLENV:-}:" in
            *":$variable"* ) ;;
            * ) WSLENV="${WSLENV:+$WSLENV:}$variable" ;;
        esac
    done
    export WSLENV
fi

fail() {
    printf 'E2E: %s\n' "$1" >&2
    exit 1
}

port_is_open() {
    (echo >"/dev/tcp/127.0.0.1/$1") >/dev/null 2>&1
}

wait_http() {
    local url="$1"
    local label="$2"
    for _ in $(seq 1 90); do
        if [[ -r /proc/version ]] && grep -qi microsoft /proc/version; then
            if powershell.exe -NoProfile -NonInteractive -Command "try { (Invoke-WebRequest -UseBasicParsing -Uri '$url' -TimeoutSec 3).StatusCode -ge 200 } catch { exit 1 }" >/dev/null 2>&1; then
                return 0
            fi
        elif curl --silent --fail "$url" >/dev/null; then
            return 0
        fi
        sleep 1
    done
    printf 'Falha ao iniciar %s. Consulte os logs em %s.\n' "$label" "$RUNTIME_DIR" >&2
    return 1
}

run_cypress() {
    local mode="$1"
    shift
    if [[ -r /proc/version ]] && grep -qi microsoft /proc/version; then
        local windows_web_dir escaped argument_list=""
        windows_web_dir="$(wslpath -w "$WEB_DIR")"
        for argument in "$@"; do
            escaped="${argument//\'/\'\'}"
            argument_list+=" '$escaped'"
        done
        powershell.exe -NoProfile -NonInteractive -Command \
            "Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue; Set-Location -LiteralPath '$windows_web_dir'; pnpm exec cypress $mode$argument_list; exit \$LASTEXITCODE"
    else
        (cd "$WEB_DIR" && pnpm exec cypress "$mode" "$@")
    fi
}

cleanup() {
    local pid
    for pid in "$WEB_PID" "$API_PID"; do
        if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
            kill -- "-$pid" 2>/dev/null || kill "$pid" 2>/dev/null || true
            wait "$pid" 2>/dev/null || true
        fi
    done
}
trap cleanup EXIT INT TERM

[[ -f "$BACKEND_DIR/e2e.env" ]] || fail "O arquivo backend/e2e.env está ausente."
[[ -f "$WEB_DIR/cypress.env.json" ]] || fail "Crie web/cypress.env.json a partir de cypress.env.json.example e informe E2E_EMAIL/E2E_PASSWORD."
command -v docker >/dev/null 2>&1 || fail "Docker não está instalado ou não está no PATH."
command -v pnpm >/dev/null 2>&1 || fail "pnpm não está instalado ou não está no PATH."
command -v setsid >/dev/null 2>&1 || fail "setsid é necessário para encerrar os servidores E2E sem afetar outros processos."
command -v curl >/dev/null 2>&1 || fail "curl não está instalado ou não está no PATH."

for port in "$API_PORT" "$WEB_PORT"; do
    if port_is_open "$port"; then
        fail "A porta $port já está em uso. Feche o serviço E2E anterior ou libere essa porta."
    fi
done

mkdir -p "$RUNTIME_DIR"
printf 'Iniciando PostgreSQL e Silo isolados para E2E...\n'
"${COMPOSE[@]}" up -d --wait

printf 'Preparando bucket de armazenamento E2E...\n'
(cd "$BACKEND_DIR" && pnpm exec node prisma/prepare-e2e-storage.mjs)

printf 'Aplicando migrações no banco fullhouse_e2e...\n'
(cd "$BACKEND_DIR" && pnpm exec prisma migrate deploy --config ./prisma-e2e.config.ts)

printf 'Preparando contas e dados demonstrativos no banco E2E...\n'
(cd "$BACKEND_DIR" && pnpm exec node prisma/seed-e2e.mjs)

printf 'Compilando API E2E em saída isolada...\n'
(cd "$BACKEND_DIR" && pnpm exec tsc --project ./tsconfig.e2e.json)

printf 'Iniciando API E2E na porta %s...\n' "$API_PORT"
(
    cd "$BACKEND_DIR"
    setsid env \
        E2E_TEST_DATABASE=1 \
        pnpm exec node ./dist-e2e/main.js >"$RUNTIME_DIR/backend.log" 2>&1 </dev/null &
    echo "$!" >"$RUNTIME_DIR/backend.pid"
)
API_PID="$(cat "$RUNTIME_DIR/backend.pid")"

printf 'Compilando frontend E2E isolado...\n'
rm -rf "$WEB_DIR/.next-e2e"
(
    cd "$WEB_DIR"
    env \
        E2E_TEST_DATABASE=1 \
        NODE_ENV=production \
        API_URL="http://localhost:$API_PORT" \
        NEXT_TELEMETRY_DISABLED=1 \
        pnpm build
)

printf 'Iniciando frontend E2E na porta %s...\n' "$WEB_PORT"
(
    cd "$WEB_DIR"
    setsid env \
        E2E_TEST_DATABASE=1 \
        NODE_ENV=production \
        API_URL="http://localhost:$API_PORT" \
        NEXT_TELEMETRY_DISABLED=1 \
        pnpm start --hostname 127.0.0.1 --port "$WEB_PORT" >"$RUNTIME_DIR/web.log" 2>&1 </dev/null &
    echo "$!" >"$RUNTIME_DIR/web.pid"
)
WEB_PID="$(cat "$RUNTIME_DIR/web.pid")"

wait_http "http://127.0.0.1:$API_PORT/" "API E2E" || exit 1
wait_http "http://127.0.0.1:$WEB_PORT/login" "frontend E2E" || exit 1

export CYPRESS_BASE_URL="http://localhost:$WEB_PORT"
if [[ "${1:-}" == "--open" ]]; then
    shift
    run_cypress open "$@"
else
    run_cypress run "$@"
fi
