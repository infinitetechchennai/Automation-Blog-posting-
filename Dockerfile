# ==========================================
# STAGE 1: Build Frontend (Vite + React)
# ==========================================
FROM node:20-alpine AS client-builder
WORKDIR /app/client

# Install client dependencies
COPY client/package*.json ./
RUN npm ci

# Copy client source and build production bundle
COPY client/ ./
RUN npm run build

# ==========================================
# STAGE 2: Production Server Runtime
# ==========================================
FROM node:20-alpine AS runner
WORKDIR /app

# Set production environment
ENV NODE_ENV=production
ENV PORT=5005

# Install server production dependencies
COPY server/package*.json ./server/
WORKDIR /app/server
RUN npm ci --omit=dev

# Copy server application code
COPY server/ ./

# Copy compiled frontend from Stage 1 into server-accessible client/dist
COPY --from=client-builder /app/client/dist /app/client/dist

# Expose internal port
EXPOSE 5005

# Start the unified production server
CMD ["node", "index.js"]
