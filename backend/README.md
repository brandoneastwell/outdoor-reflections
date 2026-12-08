<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

Set these values in `backend/.env` and run the backend commands from the
`backend` directory so NestJS loads that file:

```dotenv
SMTP_TOKEN=your-mailtrap-api-token
MAIL_FROM="Outdoor Reflections <no-reply@your-verified-domain.com>"
FRONTEND_URL=http://localhost:3000
```

The backend sends through Mailtrap's production SMTP endpoint. The token must
have permission to send from the domain used by `MAIL_FROM`; sandbox SMTP
credentials do not work with this transport.

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

### NestJS to Python AI integration test

Start the Python service with `GROQ_API_KEY` configured, then run:

```bash
AI_SERVICE_URL=http://localhost:8000 npm run test:ai-integration
```

This opt-in test checks the FastAPI health contract and sends one sentence
starter request through the real NestJS AI client. It makes one paid Groq API
request and is skipped during normal Jest runs.

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).

## Deploy to a VPS

The production Compose file runs the NestJS API, AI service, and Redis. It uses an external PostgreSQL database and a host reverse proxy. Redis persists AI quota data in a named Docker volume. The API binds to `127.0.0.1:3001` for the proxy, and the AI service and Redis are reachable within Compose only.

From the repository root on the VPS, create the production environment file and fill in its values. Use your existing production database URL to retain journals and sessions. Preserve the existing JWT secrets if you want existing sessions to remain valid.

```sh
install -m 600 backend/.env.production.example backend/.env.production.local
```

For each release, build the images, apply migrations, and start the services. The final command waits for the containers to become healthy.

```sh
docker compose --env-file backend/.env.production.local -f backend/docker-compose.prod.yml build &&
docker compose --env-file backend/.env.production.local -f backend/docker-compose.prod.yml run --rm --no-deps backend-api npm exec -- prisma migrate deploy &&
docker compose --env-file backend/.env.production.local -f backend/docker-compose.prod.yml up -d --wait
```

Configure the VPS reverse proxy to terminate HTTPS and forward API requests to `http://127.0.0.1:3001`. Set `NEXT_PUBLIC_BACKEND_API_URL` in Vercel to the public HTTPS API URL and rebuild the frontend. Set `FRONTEND_URL` in Compose to the frontend origin. Use HTTPS frontend and API subdomains of the same custom domain so browsers send the existing `SameSite=Strict` auth cookies.

For Google sign-in, set `GOOGLE_CALLBACK_URL` in `backend/.env.production.local` to the public API callback URL, such as `https://api.example.com/auth/google/callback`. Add the exact same URL under **Authorized redirect URIs** for the OAuth client in Google Cloud. After sign-in, the API sets the auth cookies and redirects to `FRONTEND_URL`.

For local development, Google sign-in defaults to `http://localhost:3001/auth/google/callback` when `GOOGLE_CALLBACK_URL` and `PORT` are unset. Register your local API callback separately if you use Google sign-in locally.
