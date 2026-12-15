#!/usr/bin/env bash
# Compila el backend Java, lo sube a S3 y despliega toda la infraestructura con CloudFormation.
# Requiere AWS CLI con credenciales activas. En una cuenta normal la plantilla crea su propio rol;
# en AWS Academy Learner Lab usa LabRole automáticamente.
set -euo pipefail
export AWS_CLI_FILE_ENCODING=UTF-8
cd "$(dirname "$0")/.."

REGION="${AWS_DEFAULT_REGION:-us-east-1}"
STACK="${STACK_NAME:-golearnme}"
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
ROLE_ARN=$(aws iam get-role --role-name LabRole --query Role.Arn --output text 2>/dev/null || true)
CODE_BUCKET="golearnme-artifacts-${ACCOUNT}"
CODE_KEY="backend/golearnme-api-$(date +%s).jar"
ORIGIN="${ALLOWED_ORIGIN:-*}"

echo "==> Compilando backend Java"
(cd backend && mvn -q -B package)

echo "==> Subiendo artefacto a s3://${CODE_BUCKET}/${CODE_KEY}"
aws s3api head-bucket --bucket "$CODE_BUCKET" 2>/dev/null || aws s3 mb "s3://${CODE_BUCKET}" --region "$REGION"
aws s3 cp backend/target/golearnme-api.jar "s3://${CODE_BUCKET}/${CODE_KEY}"

echo "==> Desplegando stack ${STACK}"
aws cloudformation deploy \
  --region "$REGION" \
  --stack-name "$STACK" \
  --template-file infra/template.yaml \
  --parameter-overrides ${ROLE_ARN:+LabRoleArn="$ROLE_ARN"} CodeBucket="$CODE_BUCKET" CodeKey="$CODE_KEY" AllowedOrigin="$ORIGIN" \
  --capabilities CAPABILITY_NAMED_IAM \
  --no-fail-on-empty-changeset

echo "==> Salidas"
aws cloudformation describe-stacks --region "$REGION" --stack-name "$STACK" \
  --query 'Stacks[0].Outputs' --output table
