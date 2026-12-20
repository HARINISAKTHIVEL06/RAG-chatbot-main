FROM node:20-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

# Pre-download Xenova/all-MiniLM-L6-v2 at build time so cold starts are fast
RUN node -e "import('./embedder.js').then(m => m.loadEmbedder())"

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "server.js"]
