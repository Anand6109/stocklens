# Use lightweight Node.js 22 (matches our ES modules + native fetch)
FROM node:22-alpine

# Set working directory inside the container
WORKDIR /app

# Copy package files first so Docker caches npm install if dependencies didn't change
COPY package*.json ./
RUN npm ci --omit=dev

# Copy backend source code
COPY server.js ./
COPY src ./src

# Express listens on port 5002
EXPOSE 5002

# Start the Express server
CMD ["node", "server.js"]
