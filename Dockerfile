FROM node:18-alpine

# Install Python
RUN apk add --no-cache python3 py3-pip sqlite

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/

# Install dependencies
RUN npm install
RUN cd server && npm install
RUN cd client && npm install

# Install Python dependencies
COPY bot/requirements.txt ./bot/
RUN pip3 install --no-cache-dir -r bot/requirements.txt

# Copy all files
COPY . .

# Build frontend
RUN cd client && npm run build

EXPOSE 8080

CMD ["npm", "start"]
