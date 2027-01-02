FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
EXPOSE 6006
CMD ["npm", "run", "storybook", "--", "--host", "0.0.0.0", "--ci"]
