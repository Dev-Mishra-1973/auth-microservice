FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy all source files
COPY . .

# Run seed before starting
RUN node seed.js

# Expose port
EXPOSE 3000

# Start the app
CMD ["node", "index.js"]