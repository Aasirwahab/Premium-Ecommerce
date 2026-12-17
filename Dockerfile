# syntax=docker/dockerfile:1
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

# Build the production version (DATABASE_URL and NEON_AUTH_COOKIE_SECRET come in as build secrets, so they are not saved in the image)
RUN --mount=type=secret,id=database_url,env=DATABASE_URL --mount=type=secret,id=neon_auth_cookie_secret,env=NEON_AUTH_COOKIE_SECRET pnpm build

EXPOSE 3000

CMD ["pnpm", "start"]