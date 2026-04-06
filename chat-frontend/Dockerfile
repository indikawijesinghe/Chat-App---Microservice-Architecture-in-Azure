# Stage 1: Build React app
FROM node:20-alpine AS build
WORKDIR /app

COPY package*.json ./
RUN npm ci --silent

COPY . .
RUN npm run build

# Stage 2: Serve with Nginx
FROM nginx:1.25-alpine
WORKDIR /usr/share/nginx/html

# Remove default nginx pages
RUN rm -rf ./*

# Copy built assets
COPY --from=build /app/dist .

# Nginx config for SPA routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

LABEL org.opencontainers.image.title="chat-frontend" \
      org.opencontainers.image.version="1.0.0" \
      org.opencontainers.image.description="Chat frontend – Azure AKS demo"

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
