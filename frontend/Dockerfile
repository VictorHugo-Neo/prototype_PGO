FROM node:22-slim AS build
WORKDIR /app
RUN npm install -g pnpm@11.28.13
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# A API fica no mesmo domínio, em /api (o Caddy encaminha para o backend).
ENV VITE_API_URL=/api
RUN pnpm build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
