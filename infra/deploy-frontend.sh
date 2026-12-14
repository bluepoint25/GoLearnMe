#!/usr/bin/env bash
# Compila el frontend React y lo publica en AWS Amplify Hosting (despliegue manual, sin conectar Git).
set -euo pipefail
cd "$(dirname "$0")/.."
REGION="${AWS_DEFAULT_REGION:-us-east-1}"
STACK="${STACK_NAME:-golearnme}"
APP_NAME="golearnme"
BRANCH="main"

out() { aws cloudformation describe-stacks --region "$REGION" --stack-name "$STACK" \
  --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }

echo "==> Generando frontend/.env.production.local desde el stack ${STACK}"
cat > frontend/.env.production.local <<ENV
VITE_API_URL=$(out ApiUrl)
VITE_USER_POOL_ID=$(out UserPoolId)
VITE_USER_POOL_CLIENT_ID=$(out UserPoolClientId)
ENV

echo "==> Compilando React + Vite"
(cd frontend && { [ -d node_modules ] || npm ci --silent; } && npm run build)

APP_ID=$(aws amplify list-apps --region "$REGION" --query "apps[?name=='${APP_NAME}'].appId | [0]" --output text | tr -d '\r')
if [ "$APP_ID" = "None" ] || [ -z "$APP_ID" ]; then
  echo "==> Creando app de Amplify"
  APP_ID=$(aws amplify create-app --region "$REGION" --name "$APP_NAME" --platform WEB \
    --custom-rules '[{"source":"</^[^.]+$|\\.(?!(css|gif|ico|jpg|jpeg|js|png|txt|svg|woff|woff2|ttf|map|json|webp)$)([^.]+$)/>","target":"/index.html","status":"200"}]' \
    --query app.appId --output text | tr -d '\r')
  aws amplify create-branch --region "$REGION" --app-id "$APP_ID" --branch-name "$BRANCH" --stage PRODUCTION >/dev/null
fi

echo "==> Empaquetando dist/"
rm -f frontend/site.zip
(cd frontend/dist && if command -v zip >/dev/null; then zip -qr ../site.zip .; else python -m zipfile -c ../site.zip *; fi)

DEPLOY=$(aws amplify create-deployment --region "$REGION" --app-id "$APP_ID" --branch-name "$BRANCH" \
  --query '[jobId, zipUploadUrl]' --output text | tr -d '\r')
JOB_ID=$(echo "$DEPLOY" | cut -f1)
UPLOAD_URL=$(echo "$DEPLOY" | cut -f2)
curl -sS -f -X PUT -H "Content-Type: application/zip" --data-binary @frontend/site.zip "$UPLOAD_URL" >/dev/null
aws amplify start-deployment --region "$REGION" --app-id "$APP_ID" --branch-name "$BRANCH" --job-id "$JOB_ID" >/dev/null

echo -n "==> Publicando (job ${JOB_ID})"
for _ in $(seq 1 60); do
  STATUS=$(aws amplify get-job --region "$REGION" --app-id "$APP_ID" --branch-name "$BRANCH" --job-id "$JOB_ID" --query job.summary.status --output text | tr -d '\r')
  [ "$STATUS" = "SUCCEED" ] || [ "$STATUS" = "FAILED" ] && break
  echo -n "."; sleep 5
done
echo " ${STATUS}"
DOMAIN=$(aws amplify get-app --region "$REGION" --app-id "$APP_ID" --query app.defaultDomain --output text | tr -d '\r')
echo "==> Sitio publicado: https://${BRANCH}.${DOMAIN}"
