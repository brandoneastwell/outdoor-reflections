import { ExecutionContext, INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../app.module';
import { ConfigModule } from '@nestjs/config';
import request from 'supertest';
import { GoogleAuthGuard } from './google-auth-guard';
import { LocalAuthGuard } from './local-auth-guard';
import { JwtAuthGuard } from './jwt-auth-guard';
import { PrismaService } from '../database/prisma.service';
import { MAIL_TRANSPORTER } from '../mail/mail.constants';
import * as bcrypt from 'bcryptjs';
import cookieParser from 'cookie-parser';
import type { Server } from 'node:http';
import type { SafeUser } from '../user/user.types';

type GoogleTestUser = {
  googleId: string;
  email: string;
  firstName: string;
  lastName: string;
};

type AuthTestRequest = {
  body: { email?: string };
  user?: SafeUser | GoogleTestUser;
};

type ValidationErrorBody = {
  statusCode: number;
  message: string;
  errors: Array<{
    path: string[];
    code: string;
  }>;
};

type MessageBody = {
  message: string;
};

function responseBody<T>(response: { body: unknown }): T {
  return response.body as T;
}

describe('Auth flow end to end tests', () => {
  let app: INestApplication;
  let httpServer: Server;
  let prisma: PrismaService;

  beforeAll(async () => {
    const googleUser = {
      googleId: 'google-123',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
    };

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        AppModule,
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),
      ],
    })
      .overrideProvider(MAIL_TRANSPORTER)
      .useValue({ sendMail: jest.fn() })
      .overrideGuard(GoogleAuthGuard)
      .useValue({
        canActivate(context: ExecutionContext) {
          const request = context.switchToHttp().getRequest<AuthTestRequest>();
          request.user = googleUser;
          return true;
        },
      })
      .overrideGuard(LocalAuthGuard)
      .useValue({
        async canActivate(context: ExecutionContext) {
          const request = context.switchToHttp().getRequest<AuthTestRequest>();
          const user = request.body?.email
            ? await prisma.userAccount.findUnique({
                where: { email: request.body.email },
              })
            : await prisma.userAccount.findFirst();

          request.user = user
            ? { id: user.id, email: user.email }
            : { id: 1, email: request.body?.email ?? 'local@example.com' };
          return true;
        },
      })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        async canActivate(context: ExecutionContext) {
          const request = context.switchToHttp().getRequest<AuthTestRequest>();
          const user = await prisma.userAccount.findFirst();
          request.user = user
            ? { id: user.id, email: user.email }
            : { id: 1, email: 'local@example.com' };
          return true;
        },
      })
      .compile();

    app = module.createNestApplication();
    app.use(cookieParser());
    await app.init();

    httpServer = app.getHttpServer() as Server;
    prisma = module.get(PrismaService);
  });

  beforeEach(async () => {
    await prisma.refreshToken.deleteMany();
    await prisma.userAccount.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST auth/register creates a local user', async () => {
    const email = `register-${Date.now()}@example.com`;
    const password = 'password123';

    await request(httpServer)
      .post('/auth/register')
      .send({ email, password })
      .expect(201);

    const createdUser = await prisma.userAccount.findUnique({
      where: { email },
    });

    expect(createdUser).not.toBeNull();
    const storedPassword = createdUser?.password;
    expect(storedPassword).not.toBeNull();
    expect(storedPassword).not.toBe(password);
    expect(await bcrypt.compare(password, storedPassword!)).toBe(true);
  });

  it('POST auth/register accepts the minimum valid password length', async () => {
    const email = `min-password-${Date.now()}@example.com`;
    const password = '1234567';

    await request(httpServer)
      .post('/auth/register')
      .send({ email, password })
      .expect(201);

    const createdUser = await prisma.userAccount.findUnique({
      where: { email },
    });

    expect(createdUser).not.toBeNull();
  });

  it('POST auth/register rejects passwords shorter than 7 characters', async () => {
    const response = await request(httpServer)
      .post('/auth/register')
      .send({
        email: `short-password-${Date.now()}@example.com`,
        password: '123456',
      })
      .expect(400);

    const body = responseBody<ValidationErrorBody>(response);
    expect(body).toMatchObject({
      statusCode: 400,
      message: 'Validation failed',
    });
    expect(body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: ['password'],
          code: 'too_small',
        }),
      ]),
    );
  });

  it('POST auth/register rejects passwords longer than 32 characters', async () => {
    const response = await request(httpServer)
      .post('/auth/register')
      .send({
        email: `long-password-${Date.now()}@example.com`,
        password: '123456789012345678901234567890123',
      })
      .expect(400);

    const body = responseBody<ValidationErrorBody>(response);
    expect(body).toMatchObject({
      statusCode: 400,
      message: 'Validation failed',
    });
    expect(body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          path: ['password'],
          code: 'too_big',
        }),
      ]),
    );
  });

  it('POST auth/login sets auth cookies for the signed-in user', async () => {
    const email = `login-${Date.now()}@example.com`;
    const password = 'password123';

    await request(httpServer)
      .post('/auth/register')
      .send({ email, password })
      .expect(201);

    const user = await prisma.userAccount.findUnique({
      where: { email },
    });

    expect(user).not.toBeNull();

    const response = await request(httpServer)
      .post('/auth/login')
      .send({ email, password })
      .expect(201);

    expect(response.get('Set-Cookie')).toBeDefined();
    expect(response.get('Set-Cookie')).toEqual(
      expect.arrayContaining([
        expect.stringContaining('access_token='),
        expect.stringContaining('refresh_token='),
      ]),
    );
  });

  it('POST auth/logout clears the auth cookies', async () => {
    const response = await request(httpServer).post('/auth/logout').expect(200);

    expect(responseBody<MessageBody>(response)).toEqual({
      message: 'Logged out',
    });

    expect(response.get('Set-Cookie')).toEqual(
      expect.arrayContaining([
        expect.stringContaining('access_token=;'),
        expect.stringContaining('refresh_token=;'),
      ]),
    );
  });

  it('POST auth/refresh returns new access token', async () => {
    const agent = request.agent(httpServer);

    const email = `refresh-${Date.now()}@example.com`;
    const password = 'password123';

    await agent.post('/auth/register').send({ email, password }).expect(201);

    await agent.post('/auth/login').send({ email, password }).expect(201);

    const response = await agent.post('/auth/refresh').expect(201);

    const cookies = response.headers['set-cookie'];
    expect(cookies).toEqual(
      expect.arrayContaining([expect.stringContaining('access_token=')]),
    );
  });

  it('POST auth/refresh rejects when the refresh cookie is missing', async () => {
    const response = await request(httpServer)
      .post('/auth/refresh')
      .expect(401);

    expect(responseBody<MessageBody>(response).message).toBe(
      'User is not signed in',
    );
  });

  it('GET auth/google returns successfully through the guard', async () => {
    await request(httpServer).get('/auth/google').expect(200);
  });

  it('GET auth/google/callback sets auth cookies and redirects to the frontend', async () => {
    const response = await request(httpServer)
      .get('/auth/google/callback')
      .expect(302)
      .expect('Location', process.env.FRONTEND_URL!);

    const cookies = response.headers['set-cookie'];
    expect(cookies).toEqual(
      expect.arrayContaining([expect.stringContaining('access_token=')]),
    );
  });

  it('GET auth/google/callback called twice returns a 409 conflict', async () => {
    const agent = request.agent(httpServer);
    await agent.get('/auth/google/callback').expect(302);

    const res = await agent.get('/auth/google/callback').expect(409);

    expect(responseBody<MessageBody>(res).message).toBe(
      'You are already signed in on this device',
    );
  });
});
