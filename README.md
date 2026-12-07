# Controlizze

A comprehensive financial management API for organizations, transactions, and financial insights.

## Table of Contents

- [Getting Started](#getting-started)
- [Installation](#installation)
- [Configuration](#configuration)
- [Development](#development)
- [API Documentation](#api-documentation)
- [Built With](#built-with)

## Getting Started

This is a monorepo project using Turbo and pnpm workspaces.

### Prerequisites

- Node.js >= 22
- pnpm >= 10.33.0

## Installation

```bash
# Install dependencies
pnpm install

# Set up environment variables
cp apps/api/.env.example apps/api/.env

# Generate database migrations
pnpm run -F @controlizze/api db:generate

# Run migrations
pnpm run -F @controlizze/api db:migrate

# Seed the database (optional)
pnpm run -F @controlizze/api db:seed
```

## Configuration

Create an `.env` file in the `apps/api` directory with the following variables:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/controlizze
JWT_SECRET=your_jwt_secret_key
RESEND_API_KEY=your_resend_api_key
```

## Development

### Start the Development Server

```bash
pnpm dev
```

The API will be available at `http://localhost:3000`

The workspace carries a pnpm patch for `next@16.2.6` that backports [Next.js PR #102498](https://github.com/vercel/next.js/pull/102498). It fixes duplicate interception rewrites when `next dev` rescans routes. Remove the patch and its pnpm configuration when upgrading to a stable Next.js release that includes the fix.

### Running Tests

```bash
# All tests
pnpm run -F @controlizze/api test

# Unit tests only
pnpm run -F @controlizze/api test:unit

# Integration tests only
pnpm run -F @controlizze/api test:integration
```

### Database Management

```bash
# Generate migrations after schema changes
pnpm run -F @controlizze/api db:generate

# Apply pending migrations
pnpm run -F @controlizze/api db:migrate

# Open Drizzle Studio
pnpm run -F @controlizze/api db:studio
```

## API Documentation

Once the development server is running, access the interactive API documentation:

- **Swagger UI**: http://localhost:3000/docs
- **Scalar API Reference**: http://localhost:3000/reference

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the `Authorization` header:

```
Authorization: Bearer {token}
```

## OAuth deployment

Apply the `0007_oauth_attempts` migration before activating the new OAuth Web and API versions together. The API requires `code`, `state` and `codeVerifier` for both providers. Complete any in-flight sign-ins by starting again after deployment. Existing sessions continue to use the `auth-token` cookie and receive the hardened attributes on their next sign-in.

Use the same Web origin in `NEXT_PUBLIC_WEB_URL` (Web), `WEB_URL` (API) and both registered provider callbacks. Use HTTPS in production and between Web and API. Local HTTP is supported on a loopback origin in development. Register `/api/auth/callback/google` and `/api/auth/callback/github` as distinct callbacks. Google needs `openid email profile`. GitHub needs `user:email` for new registrations, including users with private addresses. Reauthorize grants that lack this scope.

Keep callback query strings, OAuth request and response bodies, and authentication headers and cookies out of proxy, access and tracing logs. The application rate limit for registering and cancelling attempts is per API instance and source IP. Validate the limit against the Web server's egress IP in the deployment environment.

Run the Web OAuth tests with `pnpm --filter @controlizze/web test src/lib/oauth-flow.test.ts`.

Before enabling the release, verify real Google and GitHub sign-ins in staging using test accounts. Confirm consent and cancellation, PKCE exchange, a private verified GitHub email, and an expired or reused callback. Check that the browser returns to a clean local URL and that HTTPS session cookies survive normal navigation and are removed on logout. The GitHub callback can be checked via the existing action in a staging harness. Its button remains disabled in the shipped UI.

## Built With

- **Framework**: [Fastify](https://www.fastify.io/) v5.8
- **Database**: PostgreSQL with [Drizzle ORM](https://orm.drizzle.team/)
- **Validation**: [Zod](https://zod.dev/)
- **Authentication**: JWT with [@fastify/jwt](https://github.com/fastify/fastify-jwt)
- **API Documentation**: Swagger & Scalar API Reference
- **Testing**: Vitest

## License

ISC
