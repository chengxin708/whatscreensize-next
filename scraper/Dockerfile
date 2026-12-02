# Playwright image ships Chromium + all system libraries it needs.
FROM mcr.microsoft.com/playwright:v1.60.0-noble

RUN apt-get update && apt-get install -y --no-install-recommends git openssh-client ca-certificates && rm -rf /var/lib/apt/lists/* \
 && mkdir -p /data/repo && chown pwuser:pwuser /data/repo

WORKDIR /app
ENV NODE_ENV=production TZ=America/New_York

COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY tsconfig.json ./
COPY src ./src

# run as the unprivileged user the image provides
USER pwuser
CMD ["npx", "tsx", "src/main.ts"]
