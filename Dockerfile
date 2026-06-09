FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY database ./database
COPY scripts ./scripts

EXPOSE 3000

CMD ["node", "src/index.js"]
