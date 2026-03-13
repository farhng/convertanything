FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive

# Install all conversion engines + PDF tools + yt-dlp
RUN apt-get update && apt-get install -y \
  ffmpeg \
  imagemagick \
  libreoffice \
  calibre \
  p7zip-full \
  file \
  curl \
  qpdf \
  ghostscript \
  poppler-utils \
  tesseract-ocr \
  tesseract-ocr-eng \
  tesseract-ocr-ara \
  tesseract-ocr-spa \
  tesseract-ocr-fra \
  tesseract-ocr-deu \
  tesseract-ocr-chi-sim \
  diffutils \
  python3 \
  python3-pip \
  && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
  && apt-get install -y nodejs \
  && pip3 install --break-system-packages yt-dlp \
  && apt-get clean && rm -rf /var/lib/apt/lists/*

# Harden ImageMagick policy.xml
COPY imagemagick-policy.xml /etc/ImageMagick-6/policy.xml

# Create non-root user for running the worker
RUN groupadd -r converter && useradd -r -g converter -m -s /bin/false converter

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --production

COPY server.js ./

# Create temp directory owned by converter user
RUN mkdir -p /tmp/conversions && chown converter:converter /tmp/conversions

# Switch to non-root user
USER converter

EXPOSE 3000

CMD ["node", "server.js"]
