import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../../src/app';
import { SEED_ROLES } from '../../src/constants/roles';
import { ActivityLog } from '../../src/models/ActivityLog.model';
import { Role } from '../../src/models/Role.model';
import { User } from '../../src/models/User.model';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Role.insertMany(SEED_ROLES);
}, 60000);

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await User.deleteMany({});
  await ActivityLog.deleteMany({});
});

const employee = {
  firstName: 'Jane',
  lastName: 'Doe',
  email: 'jane.doe@example.com',
  password: 'Passw0rd!',
};

describe('POST /api/v1/auth/signup', () => {
  it('creates an Employee account', async () => {
    const res = await request(app).post('/api/v1/auth/signup').send(employee);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.role.name).toBe('employee');

    const stored = await User.findOne({ email: employee.email });
    expect(stored).not.toBeNull();
    expect(stored?.passwordHash).not.toBe(employee.password);
  });

  it('rejects a duplicate email', async () => {
    await request(app).post('/api/v1/auth/signup').send(employee);
    const res = await request(app).post('/api/v1/auth/signup').send(employee);

    expect(res.status).toBe(409);
  });

  it('rejects a weak password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/signup')
      .send({ ...employee, email: 'weak@example.com', password: 'short' });

    expect(res.status).toBe(400);
  });
});

describe('POST /api/v1/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/v1/auth/signup').send(employee);
  });

  it('logs in with correct credentials and sets a refresh cookie', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: employee.email, password: employee.password });

    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toEqual(expect.any(String));
    expect(res.headers['set-cookie']?.[0]).toMatch(/refreshToken=/);
  });

  it('rejects an incorrect password without revealing the reason', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: employee.email, password: 'WrongPass1' });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('locks the account after repeated failed attempts', async () => {
    for (let i = 0; i < 5; i += 1) {
      await request(app)
        .post('/api/v1/auth/login')
        .send({ email: employee.email, password: 'WrongPass1' });
    }

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: employee.email, password: employee.password });

    expect(res.status).toBe(423);
  });
});

describe('refresh + me + logout flow', () => {
  it('refreshes an access token using the cookie and reads /me', async () => {
    await request(app).post('/api/v1/auth/signup').send(employee);
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: employee.email, password: employee.password });

    const cookie = loginRes.headers['set-cookie'];

    const refreshRes = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toEqual(expect.any(String));

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${refreshRes.body.data.accessToken}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe(employee.email);
  });

  it('rejects /me without a token', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });
});

describe('change-password invalidates existing sessions', () => {
  it('rejects the old refresh token after a password change', async () => {
    await request(app).post('/api/v1/auth/signup').send(employee);
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: employee.email, password: employee.password });

    const cookie = loginRes.headers['set-cookie'];
    const accessToken = loginRes.body.data.accessToken;

    await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ currentPassword: employee.password, newPassword: 'NewPassw0rd!' });

    const refreshRes = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie);
    expect(refreshRes.status).toBe(401);
  });
});

describe('forgot-password / reset-password', () => {
  it('completes the reset flow end-to-end', async () => {
    await request(app).post('/api/v1/auth/signup').send(employee);

    const forgotRes = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: employee.email });

    expect(forgotRes.status).toBe(200);
    const resetLink: string = forgotRes.body.data.resetLink;
    const token = new URL(resetLink).searchParams.get('token');

    const resetRes = await request(app)
      .post('/api/v1/auth/reset-password')
      .send({ email: employee.email, token, newPassword: 'BrandNew1!' });

    expect(resetRes.status).toBe(200);

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: employee.email, password: 'BrandNew1!' });

    expect(loginRes.status).toBe(200);
  });

  it('does not reveal whether an email exists', async () => {
    const res = await request(app)
      .post('/api/v1/auth/forgot-password')
      .send({ email: 'nobody@example.com' });

    expect(res.status).toBe(200);
    expect(res.body.data).toBeNull();
  });
});
