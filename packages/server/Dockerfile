FROM node:20-alpine AS builder

# Prisma требует openssl для определения версии и работы движка
RUN apk add --no-cache openssl

WORKDIR /app

COPY package.json package-lock.json ./
COPY tsconfig.base.json ./

COPY packages/engine ./packages/engine
COPY packages/shared ./packages/shared
COPY packages/server ./packages/server

RUN npm ci

# Генерируем Prisma Client с явной целью под Alpine + OpenSSL 3.0
RUN cd packages/server && npx --no-install prisma generate --binary-targets "linux-musl-openssl-3.0.x"

RUN cd packages/server && npx --no-install tsc

FROM node:20-alpine AS runtime

# openssl нужен и в runtime для migrate deploy и работы приложения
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