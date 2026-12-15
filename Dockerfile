FROM node:22-alpine

WORKDIR /app

# 의존성 설치 및 프로덕션 프론트엔드 빌드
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
VOLUME ["/var/data"]

CMD ["npm", "start"]
