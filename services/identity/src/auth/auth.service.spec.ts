import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { RedisService } from '../redis/redis.service';
import { User } from '../users/user.entity';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  const repo = {
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn((x) => x),
    findOneOrFail: jest.fn(),
  };
  const redis = { set: jest.fn(), get: jest.fn(), del: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = 'a';
    process.env.JWT_REFRESH_SECRET = 'b';
    const mod = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getRepositoryToken(User), useValue: repo },
        { provide: RedisService, useValue: redis },
        { provide: JwtService, useValue: new JwtService({ secret: 'a' }) },
      ],
    }).compile();
    service = mod.get(AuthService);
  });

  it('registra un usuario nuevo con rol alumno por defecto', async () => {
    repo.findOne.mockResolvedValue(null);
    repo.save.mockImplementation(async (u) => ({ id: 'u1', ...u }));
    const res = await service.register({ name: 'Ana', email: 'a@a.com', password: '12345678' });
    expect(res.user.role).toBe('alumno');
    expect(res.accessToken).toBeDefined();
    expect(redis.set).toHaveBeenCalled();
  });

  it('rechaza correo duplicado', async () => {
    repo.findOne.mockResolvedValue({ id: 'x' });
    await expect(
      service.register({ name: 'Ana', email: 'a@a.com', password: '12345678' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rechaza login con contraseña incorrecta', async () => {
    repo.findOne.mockResolvedValue({ id: 'u1', passwordHash: await bcrypt.hash('otra', 10) });
    await expect(service.login({ email: 'a@a.com', password: 'mala' })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('refresh falla si el jti no coincide con Redis', async () => {
    const jwt = new JwtService({});
    const token = jwt.sign({ sub: 'u1', jti: 'abc' }, { secret: 'b' });
    redis.get.mockResolvedValue('otro');
    await expect(service.refresh(token)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});