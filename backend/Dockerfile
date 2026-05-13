# NewsFlow Backend — Production Dockerfile for Hugging Face Spaces
FROM node:18-slim

# Install only what's needed
RUN apt-get update && apt-get install -y --no-install-recommends \
    dumb-init \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install dependencies first (layer caching)
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

# Copy source
COPY . .

# Ensure uploads directory exists and is writable
RUN mkdir -p /app/uploads && chmod 777 /app/uploads

# HF Spaces requires port 7860
EXPOSE 7860

# Use dumb-init to properly handle signals
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "index.js"]
