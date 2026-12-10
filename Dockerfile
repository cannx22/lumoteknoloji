FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
# İçerik, şifre, mesajlar ve yüklenen görseller /data altında tutulur → Coolify'da kalıcı disk bağlayın
ENV NODE_ENV=production PORT=3000 STORAGE_DIR=/data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:3000/health || exit 1
CMD ["node", "server.js"]
