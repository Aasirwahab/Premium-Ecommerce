# Node 22 (Next.js 16 needs Node 20.9 or newer)
FROM node:22-alpine

WORKDIR /app

# Turn on pnpm (it ships with Node through "corepack")
RUN corepack enable

# Copy only the dependency files first, so Docker can cache the install step
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Install the exact versions from the lock file
RUN pnpm install --frozen-lockfile

# Copy the rest of the code
COPY . .

# Build the production version
RUN pnpm build

EXPOSE 3000

CMD ["pnpm", "start"]