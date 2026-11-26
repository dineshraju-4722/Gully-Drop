# Multi-stage build for GullyDrop React/Vite Frontend
FROM node:22-alpine AS builder
WORKDIR /app

ARG VITE_API_BASE_URL=
ARG VITE_WS_URL=/ws
ARG VITE_DEMO_MODE=false

ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_WS_URL=${VITE_WS_URL}
ENV VITE_DEMO_MODE=${VITE_DEMO_MODE}

COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:80/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
