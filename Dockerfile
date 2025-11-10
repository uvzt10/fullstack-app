###
# Dockerfile to build a full-stack application consisting of a React frontend and an Express backend.
# The frontend is built with Vite and the backend is a Node.js API.
#
# To build and run locally:
# docker build -t fullstack-app .
# docker run -p 8080:8080 fullstack-app

# Stage 1: build frontend
FROM node:18-alpine as frontend-builder
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm install --silent
COPY frontend .
RUN npm run build

# Stage 2: install backend dependencies
FROM node:18-alpine as backend-builder
WORKDIR /app/backend
COPY backend/package.json backend/package-lock.json* ./
RUN npm install --silent --production
COPY backend .

# Stage 3: final production image
FROM node:18-alpine
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

# Copy backend
COPY --from=backend-builder /app/backend ./backend
# Copy frontend build
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# Expose port and run server
EXPOSE 8080
CMD ["node", "backend/index.js"]