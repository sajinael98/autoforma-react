FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY website/package.json website/package-lock.json ./website/
RUN npm ci && npm ci --prefix website
COPY . .
EXPOSE 5173
CMD ["npm", "--prefix", "website", "run", "dev", "--", "--host", "0.0.0.0"]
