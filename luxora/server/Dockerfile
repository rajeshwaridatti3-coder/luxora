FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY prisma ./prisma
RUN npx prisma generate
COPY src ./src
EXPOSE 4000
CMD ["sh", "-c", "npx prisma db push && if [ \"$SEED_DEMO_DATA\" = \"true\" ]; then node prisma/seed.js; fi && node src/index.js"]
