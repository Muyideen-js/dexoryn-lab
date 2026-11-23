FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev
ENV NODE_ENV=production PORT=5173
EXPOSE 5173
VOLUME /app/data
CMD ["node", "server/index.js", "--production"]
