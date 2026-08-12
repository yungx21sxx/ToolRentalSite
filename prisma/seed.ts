import { fakerRU as faker } from '@faker-js/faker'
import { prisma } from '../server/shared/prisma.js'
import { seedCategories } from '../shared/config/seedCategories.js'

const seedRentalPoints = rentalPoints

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
        address: rentalPointData.address
      },
      create: {
        id: rentalPointData.id,
        address: rentalPointData.address
      }
    })
  }
}

function buildSeedSku(subCategorySlug: string, index: number) {
  return `seed-${subCategorySlug}-${String(index + 1).padStart(3, '0')}`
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
        SKU: {
          startsWith: 'seed-'
        }
      }
    })

    await prisma.product.createMany({
      data: Array.from({ length: productCount }, (_, index) => ({
        name: buildProductName(subCategory.name),
        SKU: buildSeedSku(subCategory.slug, index),
        InventoryNumber: faker.number.int({ min: 10000, max: 99999 }),
        subCategoryId: subCategory.id,
        descriptionHTML: buildProductDescription(),
        deposit: faker.number.int({ min: 1000, max: 20000, multipleOf: 500 }),
        dailyPrice: faker.number.int({ min: 300, max: 5000, multipleOf: 100 })
      }))
    })

    const seededProducts = await prisma.product.findMany({
      where: {
        subCategoryId: subCategory.id,
        SKU: {
          startsWith: 'seed-'
        }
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
}

async function main() {
  await seedAdminUser()
  await seedCatalogCategories()
  await seedRentalPointsData()
  const productsCount = await seedProducts()
  console.log(`Seeded ${seedCategories.length} categories, ${seedRentalPoints.length} rental points and ${productsCount} products`)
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
