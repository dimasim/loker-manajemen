import bcrypt from 'bcrypt';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { RoleType } from '@prisma/client';
import { IAuthService, IUserRepository, AuthResult } from './auth.interface';
import { RegisterDTO, LoginDTO } from './auth.schema';
import { AuthenticatedUser, JwtTokenPayload } from '../../core/types/common.types';
import { ConflictError, UnauthorizedError, NotFoundError } from '../../core/errors/app.error';
import { env } from '../../core/config/env';

const BCRYPT_SALT_ROUNDS = 12;
// Dummy hash dengan cost factor yang sama untuk mencegah timing-based user enumeration saat login
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  'dummy_anti_enumeration_placeholder_9f2a1c',
  BCRYPT_SALT_ROUNDS
);

export class AuthService implements IAuthService {
  private userRepository: IUserRepository;
  private readonly saltRounds = BCRYPT_SALT_ROUNDS;
  private readonly jwtSecret: string;
  private readonly jwtExpiresIn: string;

  constructor(userRepository: IUserRepository) {
    this.userRepository = userRepository;
    this.jwtSecret = env.JWT_SECRET;
    this.jwtExpiresIn = env.JWT_EXPIRES_IN;
  }

  public async register(dto: RegisterDTO): Promise<AuthResult> {
    const existing = await this.userRepository.findByEmail(dto.email);
    if (existing) {
      throw new ConflictError('Email sudah terdaftar. Silakan gunakan email lain atau login.');
    }

    const passwordHash = await bcrypt.hash(dto.password, this.saltRounds);

    // Registrasi publik selalu mendapat role USER (ADMIN dibuat via seed / CLI)
    const newUser = await this.userRepository.create({
      fullName: dto.fullName,
      email: dto.email,
      passwordHash,
      role: RoleType.USER,
    });

    const authenticatedUser: AuthenticatedUser = {
      id: newUser.id,
      email: newUser.email,
      fullName: newUser.fullName,
      role: newUser.role,
    };

    const token = this.generateToken(authenticatedUser);

    return { user: authenticatedUser, token };
  }

  public async login(dto: LoginDTO): Promise<AuthResult> {
    const user = await this.userRepository.findByEmail(dto.email);
    const targetHash = user ? user.passwordHash : DUMMY_PASSWORD_HASH;

    // Selalu jalankan bcrypt.compare agar waktu respons konsisten (anti-timing enumeration)
    const isMatch = await bcrypt.compare(dto.password, targetHash);

    // Gunakan satu pesan generik untuk email tidak terdaftar, password salah, maupun akun nonaktif
    if (!user || !isMatch || !user.isActive) {
      throw new UnauthorizedError('Email atau password salah.');
    }

    const authenticatedUser: AuthenticatedUser = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    };

    const token = this.generateToken(authenticatedUser);

    return { user: authenticatedUser, token };
  }

  public async getProfile(userId: string): Promise<AuthenticatedUser> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('Pengguna tidak ditemukan.');
    }

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    };
  }

  private generateToken(user: AuthenticatedUser): string {
    const payload: JwtTokenPayload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    const options: SignOptions = {
      algorithm: 'HS256',
      expiresIn: this.jwtExpiresIn as SignOptions['expiresIn'],
    };

    return jwt.sign(payload, this.jwtSecret, options);
  }
}
