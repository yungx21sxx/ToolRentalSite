import jwt from 'jsonwebtoken'

import { prisma } from '#server/shared/prisma'

export async function getUserFromToken(token: string) {
  const jwtSecret = getJwtSecret()
  try {
    if (!jwtSecret) {
      throw new Error('JWT_SECRET environment variable is not set')
    }
    const decoded = jwt.verify(token, jwtSecret) as { userId: string }
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        name: true,
        email: true,
        surname: true,
        patronymic: true,
        phone: true,
        role: true
      }
    })
    return user
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw createError({ statusCode: 401, message: 'Token expired' })
    }
    throw createError({ statusCode: 401, message: 'Invalid token' })
  }
}

export function getJwtSecret() {
  const jwtSecret = process.env.JWT_SECRET as string
  if (!jwtSecret) {
    throw new Error('JWT_SECRET environment variable is not set')
  }
  return jwtSecret
}

export function generateToken(userId: string) {
  const jwtSecret = getJwtSecret()
  return jwt.sign({ userId }, jwtSecret, { expiresIn: '21d' })
}
