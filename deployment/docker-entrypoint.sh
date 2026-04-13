#!/bin/sh
cat > /usr/share/nginx/html/prov-vis-app/env-config.js <<EOF
window.__env = { baseUrl: "${PROV_API_BASE_URL:-https://prov-api.apps.dev-adacloud.ebrains.eu}" };
EOF
exec "$@"
