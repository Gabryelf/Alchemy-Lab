FROM node:20-alpine AS builder

# openssl нужен Prisma для определения версии и загрузки движка
RUN apk add --no-cache openssl

WORKDIR /app

COPY package.json package-lock.json ./
COPY tsconfig.base.json ./

COPY packages/engine ./packages/engine
COPY packages/shared ./packages/shared
COPY packages/server ./packages/server

RUN npm ci

# Цель сборки движка задана в schema.prisma (binaryTargets)
RUN cd packages/server && npx --no-install prisma generate

RUN cd packages/server && npx --no-install tsc

FROM node:20-alpine AS runtime

RUN apk add --no-cache openssl

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/package.json ./

WORKDIR /app/packages/server

COPY --from=builder /app/packages/server/entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh

EXPOSE 3001
CMD ["./entrypoint.sh"]