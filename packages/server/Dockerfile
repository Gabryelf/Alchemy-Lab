FROM node:20-alpine AS builder

RUN apk add --no-cache openssl

WORKDIR /app

COPY package.json package-lock.json ./
COPY tsconfig.base.json ./

COPY packages/engine ./packages/engine
COPY packages/shared ./packages/shared
COPY packages/server ./packages/server

RUN npm ci

# 1. Собираем engine
RUN cd packages/engine && npx --no-install tsc

# 2. Собираем shared
RUN cd packages/shared && npx --no-install tsc

# 3. Генерируем Prisma Client
RUN cd packages/server && npx --no-install prisma generate

# 4. Собираем server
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