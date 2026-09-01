import { fakerRU as faker } from '@faker-js/faker'
import { prisma } from '../server/shared/prisma.js'
import { rentalPoints } from '../shared/config/rental-points'
import { seedCategories } from '../shared/config/seedCategories.js'

const seedRentalPoints = rentalPoints
const SEED_SKU_LENGTH = 8
const SEED_SKU_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
const SEED_SKU_CHARACTERS = SEED_SKU_ALPHABET.split('')
const generatedSeedSkus = new Set<string>()

async function seedCatalogCategories() {
  for (const categoryData of seedCategories) {
    const existingCategory = await prisma.category.findFirst({
      where: {
        slug: categoryData.slug
      },
      select: {
        id: true
      }
    })

    const category = existingCategory
      ? await prisma.category.update({
          where: {
            id: existingCategory.id
          },
          data: {
            name: categoryData.name,
            slug: categoryData.slug
          }
        })
      : await prisma.category.create({
          data: {
            name: categoryData.name,
            slug: categoryData.slug
          }
        })

    for (const subCategoryData of categoryData.subCategories) {
      const existingSubCategory = await prisma.subCategory.findFirst({
        where: {
          categoryId: category.id,
          slug: subCategoryData.slug
        },
        select: {
          id: true
        }
      })

      if (existingSubCategory) {
        await prisma.subCategory.update({
          where: {
            id: existingSubCategory.id
          },
          data: {
            name: subCategoryData.name,
            slug: subCategoryData.slug,
            categoryId: category.id
          }
        })

        continue
      }

      await prisma.subCategory.create({
        data: {
          name: subCategoryData.name,
          slug: subCategoryData.slug,
          categoryId: category.id
        }
      })
    }
  }
}

async function seedRentalPointsData() {
  for (const rentalPointData of seedRentalPoints) {
    await prisma.rentalPoint.upsert({
      where: {
        id: rentalPointData.id
      },
      update: {
        address: rentalPointData.address,
        label: rentalPointData.label
      },
      create: {
        id: rentalPointData.id,
        address: rentalPointData.address,
        label: rentalPointData.label
      }
    })
  }
}

function buildSeedSku() {
  let sku = ''

  do {
    sku = Array.from({ length: SEED_SKU_LENGTH }, () => {
      return faker.helpers.arrayElement(SEED_SKU_CHARACTERS)
    }).join('')
  } while (generatedSeedSkus.has(sku))

  generatedSeedSkus.add(sku)

  return sku
}

function buildProductName(subCategoryName: string) {
  return `${subCategoryName} ${faker.number.int({ min: 100, max: 999 })}`
}

function buildProductDescription() {
  return [
    `<p>${faker.commerce.productDescription()}</p>`,
    `<p>${faker.lorem.sentences(2)}</p>`
  ].join('')
}

function buildProductRentalPointLinks(productId: string) {
  const selectedRentalPoints = faker.helpers.arrayElements(
    seedRentalPoints,
    faker.number.int({ min: 1, max: seedRentalPoints.length })
  )

  return selectedRentalPoints.map(rentalPoint => ({
    productId,
    rentalPointId: rentalPoint.id,
    stockQuantity: faker.number.int({ min: 1, max: 5 }),
    isActive: true
  }))
}

async function seedProducts() {
  const subCategories = await prisma.subCategory.findMany({
    select: {
      id: true,
      name: true,
      slug: true
    },
    orderBy: [
      {
        categoryId: 'asc'
      },
      {
        slug: 'asc'
      }
    ]
  })

  let totalProducts = 0

  for (const subCategory of subCategories) {
    const productCount = faker.number.int({ min: 10, max: 40 })

    await prisma.product.deleteMany({
      where: {
        subCategoryId: subCategory.id,
        mock: true
      }
    })

    await prisma.product.createMany({
      data: Array.from({ length: productCount }, () => {
        const dailyPrice = faker.number.int({ min: 300, max: 5000, multipleOf: 100 })

        return {
          name: buildProductName(subCategory.name),
          SKU: buildSeedSku(),
          InventoryNumber: faker.number.int({ min: 10000, max: 99999 }),
          subCategoryId: subCategory.id,
          descriptionHTML: buildProductDescription(),
          deposit: Math.trunc(dailyPrice / 2),
          dailyPrice,
          mock: true
        }
      })
    })

    const seededProducts = await prisma.product.findMany({
      where: {
        subCategoryId: subCategory.id,
        mock: true
      },
      select: {
        id: true
      }
    })

    const inventoryRows = seededProducts.flatMap(product => buildProductRentalPointLinks(product.id))

    if (inventoryRows.length > 0) {
      await prisma.productRentalPoint.createMany({
        data: inventoryRows
      })
    }

    totalProducts += productCount
  }

  return totalProducts
}

async function seedAdminUser() {
  await prisma.user.create({
    data: {
      email: 'yungx21sxx@gmail.com',
      role: 'Admin',
      name: 'Сергей',
      surname: 'Молчанов',
      phone: '+79288514084',
      temporary: true,
      emailVerified: true
    }
  })
  await prisma.user.create({
    data: {
      email: 'iurii10031999@gmail.com',
      role: 'Admin',
      name: 'Чернышев',
      surname: 'Юрий',
      phone: '+79282466640',
      temporary: true,
      emailVerified: true
    }
  })
}

async function main() {
  // await seedAdminUser()
  // await seedCatalogCategories()
  // await seedRentalPointsData()
  // const productsCount = await seedProducts()
  console.log(`Seeded ${seedCategories.length} categories, ${seedRentalPoints.length} rental points`)
  await prisma.product.deleteMany({
    where: {
      mock: true
    }
  })
}

main()
  .catch((error) => {
    console.error('Failed to seed catalog data')
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
