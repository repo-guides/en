FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
RUN mkdir -p /var/data && chown node:node /var/data
COPY --chown=node:node package.json ./
COPY --chown=node:node src ./src
COPY --chown=node:node data ./data
USER node
EXPOSE 8787
CMD ["node","src/server.js"]
