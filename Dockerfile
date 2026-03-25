FROM node:20-alpine AS base

WORKDIR /app

RUN corepack enable

COPY package.json ./
RUN pnpm install --no-frozen-lockfile

COPY . .

RUN pnpm build

EXPOSE 3000 50051

CMD ["pnpm", "start:docker"]
