// import { PrismaClient } from '@prisma/client'
// const prisma = new PrismaClient()

// async function main() {
//   // await seedAdminUser()
//   // await seedCatalogCategories()
//   // await seedRentalPointsData()
//   // const productsCount = await seedProducts()
//   // console.log(`Seeded ${seedCategories.length} categories, ${seedRentalPoints.length} rental points, ${productsCount} products`)
//   await prisma.product.deleteMany({
//     where: {
//       mock: true
//     }
//   })
// }

// main()
//   .catch((error) => {
//     console.error('Failed to seed catalog data')
//     console.error(error)
//     process.exitCode = 1
//   })
//   .finally(async () => {
//     await prisma.$disconnect()
//   })
