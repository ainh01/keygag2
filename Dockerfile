# Use lightweight Node image
FROM node:18-alpine

# Create app directory
WORKDIR /usr/src/app

# Install dependencies (express and cors)
RUN npm init -y && \
    npm install express cors

# Copy source code
COPY app.js .

# Expose the port requested
EXPOSE 3001

# Run the application
CMD [ "node", "app.js" ]
