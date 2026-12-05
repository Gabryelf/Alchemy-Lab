FROM node:20-alpine AS builder

WORKDIR /app

# Копируем корневые файлы workspace
COPY package.json package-lock.json ./
COPY tsconfig.base.json ./

# Копируем все пакеты
COPY packages/engine ./packages/engine
COPY packages/shared ./packages/shared
COPY packages/server ./packages/server

# Устанавливаем зависимости (все workspace)
RUN npm ci

# Генерируем Prisma Client (используем локальный бинарник, не npx)
RUN cd packages/server && ./node_modules/.bin/prisma generate

# Собираем TypeScript
RUN cd packages/server && npx tsc

FROM node:20-alpine AS runtime

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/package.json ./

WORKDIR /app/packages/server

# Копируем entrypoint в runtime-стадию
COPY --from=builder /app/packages/server/entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh

EXPOSE 3001
CMD ["./entrypoint.sh"]