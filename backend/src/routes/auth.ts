import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { PrismaClient } from '@prisma/client';
import { hashPassword, verifyPassword, generateOTP } from '../utils/auth';

const prisma = new PrismaClient();

const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

const requestPasswordResetSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
  newPassword: z.string().min(8),
});

export default async function authRoutes(fastify: FastifyInstance) {
  // Signup
  fastify.post('/signup', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = signupSchema.parse(request.body);
      
      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { email: body.email },
      });
      
      if (existingUser) {
        return reply.status(400).send({ error: 'User already exists' });
      }
      
      // Hash password
      const passwordHash = await hashPassword(body.password);
      
      // Create user
      const user = await prisma.user.create({
        data: {
          email: body.email,
          passwordHash,
          name: body.name,
        },
      });
      
      // Generate tokens
      const accessToken = fastify.jwt.sign(
        { userId: user.id, email: user.email },
        { expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m' }
      );
      
      const refreshToken = fastify.jwt.sign(
        { userId: user.id, email: user.email },
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRY || '7d' }
      );
      
      // Store refresh token
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);
      
      await prisma.refreshToken.create({
        data: {
          userId: user.id,
          token: refreshToken,
          expiresAt,
        },
      });
      
      return reply.send({
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: error.errors });
      }
      reply.status(500).send({ error: 'Internal server error' });
    }
  });
  
  // Login
  fastify.post('/login', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = loginSchema.parse(request.body);
      
      // Find user
      const user = await prisma.user.findUnique({
        where: { email: body.email },
      });
      
      if (!user) {
        return reply.status(401).send({ error: 'Invalid credentials' });
      }
      
      // Verify password
      const isValid = await verifyPassword(user.passwordHash, body.password);
      
      if (!isValid) {
        return reply.status(401).send({ error: 'Invalid credentials' });
      }
      
      // Generate tokens
      const accessToken = fastify.jwt.sign(
        { userId: user.id, email: user.email },
        { expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m' }
      );
      
      const refreshToken = fastify.jwt.sign(
        { userId: user.id, email: user.email },
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRY || '7d' }
      );
      
      // Store refresh token
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);
      
      await prisma.refreshToken.create({
        data: {
          userId: user.id,
          token: refreshToken,
          expiresAt,
        },
      });
      
      return reply.send({
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: error.errors });
      }
      reply.status(500).send({ error: 'Internal server error' });
    }
  });
  
  // Refresh token
  fastify.post('/refresh', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { refreshToken } = request.body as { refreshToken: string };
      
      if (!refreshToken) {
        return reply.status(400).send({ error: 'Refresh token required' });
      }
      
      // Verify refresh token
      const decoded = fastify.jwt.verify(refreshToken) as {
        userId: string;
        email: string;
      };
      
      // Check if token exists in database
      const tokenRecord = await prisma.refreshToken.findUnique({
        where: { token: refreshToken },
      });
      
      if (!tokenRecord || tokenRecord.expiresAt < new Date()) {
        return reply.status(401).send({ error: 'Invalid or expired refresh token' });
      }
      
      // Generate new access token
      const accessToken = fastify.jwt.sign(
        { userId: decoded.userId, email: decoded.email },
        { expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m' }
      );
      
      return reply.send({ accessToken });
    } catch (error) {
      reply.status(401).send({ error: 'Invalid refresh token' });
    }
  });
  
  // Request password reset (generate OTP)
  fastify.post('/request-password-reset', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = requestPasswordResetSchema.parse(request.body);
      
      const user = await prisma.user.findUnique({
        where: { email: body.email },
      });
      
      if (!user) {
        // Don't reveal if user exists
        return reply.send({ message: 'If the email exists, an OTP has been sent' });
      }
      
      // Generate OTP
      const code = generateOTP();
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + 15); // OTP valid for 15 minutes
      
      // Store OTP
      await prisma.oTP.create({
        data: {
          userId: user.id,
          code,
          expiresAt,
        },
      });
      
      // In production, send email here
      // For now, we'll log it (in production, use a service like SendGrid, AWS SES, etc.)
      console.log(`OTP for ${body.email}: ${code}`);
      
      return reply.send({ message: 'If the email exists, an OTP has been sent' });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: error.errors });
      }
      reply.status(500).send({ error: 'Internal server error' });
    }
  });
  
  // Reset password with OTP
  fastify.post('/reset-password', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const body = resetPasswordSchema.parse(request.body);
      
      const user = await prisma.user.findUnique({
        where: { email: body.email },
      });
      
      if (!user) {
        return reply.status(400).send({ error: 'Invalid email or OTP' });
      }
      
      // Find valid OTP
      const otp = await prisma.oTP.findFirst({
        where: {
          userId: user.id,
          code: body.code,
          used: false,
          expiresAt: {
            gt: new Date(),
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
      
      if (!otp) {
        return reply.status(400).send({ error: 'Invalid or expired OTP' });
      }
      
      // Update password
      const passwordHash = await hashPassword(body.newPassword);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      });
      
      // Mark OTP as used
      await prisma.oTP.update({
        where: { id: otp.id },
        data: { used: true },
      });
      
      // Invalidate all refresh tokens
      await prisma.refreshToken.deleteMany({
        where: { userId: user.id },
      });
      
      return reply.send({ message: 'Password reset successfully' });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.status(400).send({ error: error.errors });
      }
      reply.status(500).send({ error: 'Internal server error' });
    }
  });
  
  // Logout (invalidate refresh token)
  fastify.post('/logout', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { refreshToken } = request.body as { refreshToken: string };
      
      if (refreshToken) {
        await prisma.refreshToken.deleteMany({
          where: { token: refreshToken },
        });
      }
      
      return reply.send({ message: 'Logged out successfully' });
    } catch (error) {
      reply.status(500).send({ error: 'Internal server error' });
    }
  });
}

