FROM node:20-alpine AS builder

WORKDIR /app

# Копируем корневые файлы workspace
COPY package.json package-lock.json ./
COPY tsconfig.base.json ./

# Копируем все пакеты
COPY packages/engine ./packages/engine
COPY packages/shared ./packages/shared
COPY packages/server/entrypoint.sh ./entrypoint.sh
RUN chmod +x ./entrypoint.sh
CMD ["./entrypoint.sh"]

# Устанавливаем зависимости (все workspace)
RUN npm ci

# Генерируем Prisma Client
RUN cd packages/server && npx prisma generate

# Собираем TypeScript (если используешь tsc; на этапе разработки можно tsx)
RUN cd packages/server && npx tsc

FROM node:20-alpine AS runtime

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/package.json ./

WORKDIR /app/packages/server

EXPOSE 3001
CMD ["node", "dist/index.js"]