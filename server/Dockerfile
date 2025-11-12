FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# 服务端口，默认为 3001（可通过环境变量 PORT 覆盖）
EXPOSE 3001

CMD ["node", "index.js"]