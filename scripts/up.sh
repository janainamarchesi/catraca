#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

PORT="${PORT:-3000}"
export PORT

docker compose up --build -d

echo "Aguardando http://127.0.0.1:${PORT}/health ..."
for attempt in $(seq 1 90); do
  if curl -fsS "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1; then
    echo "Catraca no ar em http://127.0.0.1:${PORT}"
    echo "Web:    http://127.0.0.1:${PORT}"
    echo "API:    http://127.0.0.1:${PORT}/api/partner"
    exit 0
  fi
  sleep 1
done

echo "A aplicação não respondeu em 90s. Logs:" >&2
docker compose logs >&2
exit 1
