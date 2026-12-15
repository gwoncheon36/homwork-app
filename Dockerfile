FROM node:22-alpine

WORKDIR /app

# ?˜ì¡´???¤ì¹˜ ë°??„ë¡œ?•ì…˜ ?„ë¡ ?¸ì—”??ë¹Œë“œ
COPY package*.json ./
RUN npm ci

COPY index.html vite.config.js ./
COPY src ./src
COPY server ./server
COPY uploads/.gitkeep ./uploads/.gitkeep

RUN npm run build && npm prune --omit=dev

ENV NODE_ENV=production
ENV PORT=3001
ENV HOST=0.0.0.0
ENV DATA_DIR=/var/data

RUN mkdir -p /var/data

EXPOSE 3001

CMD ["npm", "start"]
