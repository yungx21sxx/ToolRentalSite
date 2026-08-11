import jwt from 'jsonwebtoken'

import { prisma } from '#server/shared/prisma'

export async function getUserFromToken(token: string) {
  try {
    const decoded = jwt.verify(token, 'gjc8aKwxK3dWgg00XiGqgaWXCuixVb7v') as { userId: string }
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        name: true,
        email: true,
        surname: true,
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

export function generateToken(userId: string) {
  return jwt.sign({ userId }, 'gjc8aKwxK3dWgg00XiGqgaWXCuixVb7v', { expiresIn: '21d' })
}
