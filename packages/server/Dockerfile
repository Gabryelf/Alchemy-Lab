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

# Генерируем Prisma Client.
# npx --no-install гарантирует, что будет использован локально установленный
# prisma@5.22.0 (в корневом node_modules/.bin), а не скачается Prisma 7.
RUN cd packages/server && npx --no-install prisma generate

# Собираем TypeScript
RUN cd packages/server && npx --no-install tsc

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