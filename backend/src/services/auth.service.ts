import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma';
import { ApiError } from '../utils/apiResponse';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { env } from '../config/env';

export class AuthService {
  static async register(name: string, email: string, password: string) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ApiError(409, 'A user with this email already exists');
    }

    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashed },
    });

    return AuthService.issueTokens(user.id, user.role);
  }

  static async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new ApiError(401, 'Invalid email or password');
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      throw new ApiError(401, 'Invalid email or password');
    }

    return AuthService.issueTokens(user.id, user.role);
  }

  static async issueTokens(userId: string, role: 'ADMIN' | 'USER') {
    const accessToken = signAccessToken({ userId, role });
    const refreshToken = signRefreshToken({ userId });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + env.jwtRefreshExpiryDays);

    await prisma.refreshToken.create({
      data: { token: refreshToken, userId, expiresAt },
    });

    const user = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true },
    });

    return { accessToken, refreshToken, user };
  }

  static async refresh(oldToken: string) {
    let payload: { userId: string };
    try {
      payload = verifyRefreshToken(oldToken);
    } catch {
      throw new ApiError(401, 'Invalid or expired refresh token');
    }

    const stored = await prisma.refreshToken.findUnique({ where: { token: oldToken } });
    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw new ApiError(401, 'Refresh token is no longer valid');
    }

    // Rotate: revoke old token, issue a new pair
    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revoked: true } });

    const user = await prisma.user.findUniqueOrThrow({ where: { id: payload.userId } });
    return AuthService.issueTokens(user.id, user.role);
  }

  static async logout(refreshToken: string) {
    await prisma.refreshToken.updateMany({
      where: { token: refreshToken },
      data: { revoked: true },
    });
  }
}
