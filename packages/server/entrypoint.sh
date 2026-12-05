#!/bin/sh
set -e

echo "Running Prisma migrations..."
npx --no-install prisma migrate deploy

echo "Starting server..."
exec node dist/index.js