FROM node:22-alpine

WORKDIR /app

# Notes and study progress live on a persistent disk mounted at /var/data.
# The notes bundled in the image are copied there once (see lib/seed.js).
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3456 \
    NOTES_DIR=/var/data/notes \
    DATA_DIR=/var/data/data \
    SEED_NOTES_DIR=/app/notes \
    SEED_STORIES_FILE=/app/seed/stories.json

COPY package.json server.js ./
COPY lib ./lib
COPY public ./public
COPY notes ./notes
COPY seed ./seed

EXPOSE 3456
CMD ["node", "server.js"]
