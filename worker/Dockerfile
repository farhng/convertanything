FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive

# Install all conversion engines
RUN apt-get update && apt-get install -y \
  ffmpeg \
  imagemagick \
  libreoffice \
  calibre \
  p7zip-full \
  curl \
  && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
  && apt-get install -y nodejs \
  && apt-get clean && rm -rf /var/lib/apt/lists/*

# Fix ImageMagick policy to allow PDF operations
RUN sed -i 's/rights="none" pattern="PDF"/rights="read|write" pattern="PDF"/' /etc/ImageMagick-6/policy.xml || true

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --production

COPY server.js ./

EXPOSE 3000

CMD ["node", "server.js"]
