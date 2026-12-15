#!/usr/bin/env bash
# Agrega una cuenta (ya registrada) al grupo ong-admins para que pueda aprobar solicitudes.
# Uso: bash infra/make-admin.sh correo@ejemplo.org
set -euo pipefail
export AWS_CLI_FILE_ENCODING=UTF-8
EMAIL="${1:?Indica el correo de la cuenta}"
STACK="${STACK:-golearnme}"
POOL=$(aws cloudformation describe-stacks --stack-name "$STACK" \
  --query "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue" --output text | tr -d '\r')
USERNAME=$(aws cognito-idp list-users --user-pool-id "$POOL" --filter "email = \"$EMAIL\"" \
  --query 'Users[0].Username' --output text | tr -d '\r')
if [ -z "$USERNAME" ] || [ "$USERNAME" = "None" ]; then
  echo "No existe una cuenta con ese correo. Regístrate primero en la página." >&2; exit 1
fi
aws cognito-idp admin-add-user-to-group --user-pool-id "$POOL" --username "$USERNAME" --group-name ong-admins
echo "Listo: $EMAIL ahora es parte del equipo de la ONG. Cierra sesión y vuelve a entrar para ver el panel."
