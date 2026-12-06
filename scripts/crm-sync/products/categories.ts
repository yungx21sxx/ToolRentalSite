import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { prisma } from '../prisma.js'

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url))
const OUTPUT_PATH = path.join(SRC_DIR, 'categories.json')
const SUBCATEGORIES_PATH = path.join(SRC_DIR, 'subcategories.json')

interface CategoryJsonSubCategory {
  id: string | null
  name: string
  slug: string
}

interface CategoryJson {
  id: string | null
  name: string
  slug: string
  subCategories: CategoryJsonSubCategory[]
}

async function clearProducts() {
  const [photos, inventory, bookingItems, products] = await prisma.$transaction([
    prisma.photo.deleteMany(),
    prisma.productRentalPoint.deleteMany(),
    prisma.bookingItem.deleteMany(),
    prisma.product.deleteMany()
  ])

  console.log(
    `Deleted products=${products.count}, photos=${photos.count}, inventory=${inventory.count}, bookingItems=${bookingItems.count}`
  )
}

async function syncCategories(categories: CategoryJson[]) {
  const categoryIds = categories
    .map(category => category.id)
    .filter((id): id is string => Boolean(id))
  const keepSubcategoryIds = categories
    .flatMap(category => category.subCategories.map(subCategory => subCategory.id))
    .filter((id): id is string => Boolean(id))

  let createdCategories = 0
  let createdSubcategories = 0

  for (const category of categories) {
    const savedCategory = category.id
      ? await prisma.category.update({
          where: { id: category.id },
          data: {
            name: category.name,
            slug: category.slug
          }
        })
      : await prisma.category.create({
          data: {
            name: category.name,
            slug: category.slug
          }
        })

    if (!category.id) {
      category.id = savedCategory.id
      createdCategories++
    }

    for (const subCategory of category.subCategories) {
      if (subCategory.id) {
        const existing = await prisma.subCategory.findUnique({
          where: { id: subCategory.id },
          select: { id: true }
        })

        if (existing) {
          await prisma.subCategory.update({
            where: { id: subCategory.id },
            data: {
              name: subCategory.name,
              slug: subCategory.slug,
              categoryId: savedCategory.id
            }
          })
          continue
        }
      }

      const created = await prisma.subCategory.create({
        data: {
          name: subCategory.name,
          slug: subCategory.slug,
          categoryId: savedCategory.id
        }
      })

      subCategory.id = created.id
      createdSubcategories++
    }
  }

  const deletedSubcategories = await prisma.subCategory.deleteMany({
    where: keepSubcategoryIds.length > 0
      ? { id: { notIn: keepSubcategoryIds } }
      : undefined
  })
  const deletedCategories = await prisma.category.deleteMany({
    where: categoryIds.length > 0
      ? { id: { notIn: categoryIds } }
      : undefined
  })

  await fs.writeFile(OUTPUT_PATH, JSON.stringify(categories, null, 2), 'utf-8')

  console.log(
    `Synced ${categories.length} categories. createdCategories=${createdCategories}, createdSubcategories=${createdSubcategories}, deletedCategories=${deletedCategories.count}, deletedSubcategories=${deletedSubcategories.count}`
  )
}

const additions: Array<{
  name: string
  slug: string
  subCategories: Array<{ name: string, slug: string }>
}> = [
  {
    name: 'Оборудование для бетона',
    slug: 'oborudovanie_dlya_betona',
    subCategories: [
      { name: 'Резчики швов', slug: 'rezchiki_shvov' },
      { name: 'Вертолеты', slug: 'vertolety' },
      { name: 'Гладилки', slug: 'gladilki' },
      { name: 'Бензорезы', slug: 'benzorezy' }
    ]
  },
  {
    name: 'Сварка и пайка',
    slug: 'svarka_i_payka',
    subCategories: [
      { name: 'Паяльник для ПВХ-мембран', slug: 'payalnik_dlya_pvkh_membran' },
      { name: 'Фен строительный', slug: 'fen_stroitelnyy' }
    ]
  },
  {
    name: 'Турестический инвентарь',
    slug: 'tourism',
    subCategories: [
      { name: 'Сапборды', slug: 'sapbordy' },
      { name: 'Байдарки', slug: 'baydarki' },
      { name: 'Фонари', slug: 'fonari' },
      { name: 'Электростанции', slug: 'elektrostantsii' },
      { name: 'Повербанки', slug: 'poverbanki' },
      { name: 'Спальные мешки', slug: 'spalnye_meshki' },
      { name: 'Корематы', slug: 'korematy' },
      { name: 'Холодильники', slug: 'kholodilniki' },
      { name: 'Вентиляторы', slug: 'ventilyatory' },
      { name: 'Походные печки', slug: 'pokhodnye_pechki' }
    ]
  },
  {
    name: 'Ручной инструмент',
    slug: 'ruchnoy_instrument',
    subCategories: [
      { name: 'Топоры', slug: 'topory' },
      { name: 'Молотки', slug: 'molotki' },
      { name: 'Кувалды', slug: 'kuvaldy' },
      { name: 'Ключи', slug: 'klyuchi' },
      { name: 'Трубогибы', slug: 'trubogiby' },
      { name: 'Арматурогибы', slug: 'armaturogiby' },
      { name: 'Клещи', slug: 'kleshchi' },
      { name: 'Секаторы', slug: 'sekatory' },
      { name: 'Стрипперы', slug: 'strippery' }
    ]
  }
]

async function addMissingCategories() {
  let createdCategories = 0
  let createdSubcategories = 0

  for (const addition of additions) {
    const existingCategory = await prisma.category.findFirst({
      where: {
        OR: [
          { name: addition.name },
          { slug: addition.slug }
        ]
      },
      select: { id: true, name: true }
    })

    const category = existingCategory
      ?? await prisma.category.create({
        data: {
          name: addition.name,
          slug: addition.slug
        },
        select: { id: true, name: true }
      })

    if (!existingCategory)
      createdCategories++

    for (const subCategory of addition.subCategories) {
      const existing = await prisma.subCategory.findFirst({
        where: {
          categoryId: category.id,
          OR: [
            { name: subCategory.name },
            { slug: subCategory.slug }
          ]
        },
        select: { id: true }
      })

      if (existing)
        continue

      await prisma.subCategory.create({
        data: {
          name: subCategory.name,
          slug: subCategory.slug,
          categoryId: category.id
        }
      })
      createdSubcategories++
    }
  }

  console.log(
    `Added categories=${createdCategories}, subcategories=${createdSubcategories}. Nothing deleted.`
  )
}

async function findCategory(name: string) {
  const category = await prisma.category.findFirst({
    where: { name },
    select: { id: true, name: true }
  })

  if (!category)
    throw new Error(`Category not found: ${name}`)
  return category
}

async function findSubCategory(categoryId: string, name: string) {
  const subCategory = await prisma.subCategory.findFirst({
    where: { categoryId, name },
    select: { id: true, name: true }
  })

  if (!subCategory)
    throw new Error(`Subcategory not found: ${name}`)
  return subCategory
}

async function renameCategory(name: string, nextName: string, slug: string) {
  const category = await findCategory(name)
  await prisma.category.update({
    where: { id: category.id },
    data: { name: nextName, slug }
  })
}

async function renameSubCategory(
  categoryName: string,
  name: string,
  nextName: string,
  slug: string
) {
  const category = await findCategory(categoryName)
  const subCategory = await findSubCategory(category.id, name)
  await prisma.subCategory.update({
    where: { id: subCategory.id },
    data: { name: nextName, slug }
  })
}

async function moveSubCategory(
  fromCategoryName: string,
  name: string,
  toCategoryName: string,
  nextName = name,
  nextSlug?: string
) {
  const fromCategory = await findCategory(fromCategoryName)
  const toCategory = await findCategory(toCategoryName)
  const subCategory = await findSubCategory(fromCategory.id, name)

  await prisma.subCategory.update({
    where: { id: subCategory.id },
    data: {
      categoryId: toCategory.id,
      name: nextName,
      ...(nextSlug ? { slug: nextSlug } : {})
    }
  })
}

async function removeSubCategory(categoryName: string, name: string) {
  const category = await findCategory(categoryName)
  const subCategory = await findSubCategory(category.id, name)
  const products = await prisma.product.count({
    where: { subCategoryId: subCategory.id }
  })

  if (products > 0) {
    throw new Error(`Cannot remove ${name}: ${products} products still attached`)
  }

  await prisma.subCategory.delete({ where: { id: subCategory.id } })
}

async function fixCategoryStructure() {
  await renameCategory(
    'Турестический инвентарь',
    'Туристический инвентарь',
    'turisticheskiy_inventar'
  )
  await renameCategory(
    'Леса и опалубка',
    'Леса и лестницы',
    'lesa_i_lestnitsy'
  )
  await renameCategory(
    'Тепловые пушки',
    'Обогрев, осушение и вентиляция',
    'obogrev_osushenie_i_ventilyatsiya'
  )

  await renameSubCategory(
    'Оборудование для бетона',
    'Вертолеты',
    'Затирочные машины (вертолеты)',
    'zatirochnye_mashiny_vertolety'
  )
  await renameSubCategory(
    'Оборудование для бетона',
    'Гладилки',
    'Гладилки для бетона',
    'gladilki_dlya_betona'
  )
  await renameSubCategory(
    'Ручной инструмент',
    'Арматурогибы',
    'Арматурогибы (армогибы)',
    'armaturogiby'
  )
  await renameSubCategory(
    'Туристический инвентарь',
    'Корематы',
    'Карематы',
    'karematy'
  )
  await renameSubCategory(
    'Туристический инвентарь',
    'Повербанки',
    'Портативные аккумуляторы (пауэрбанки)',
    'portativnye_akkumulyatory'
  )
  await renameSubCategory(
    'Туристический инвентарь',
    'Холодильники',
    'Походные холодильники',
    'pokhodnye_kholodilniki'
  )
  await renameSubCategory(
    'Туристический инвентарь',
    'Вентиляторы',
    'Походные вентиляторы',
    'pokhodnye_ventilyatory'
  )
  await renameSubCategory(
    'Туристический инвентарь',
    'Электростанции',
    'Портативные электростанции',
    'portativnye_elektrostantsii'
  )

  await moveSubCategory(
    'Оборудование для бетона',
    'Бензорезы',
    'Дорожно-строительная техника'
  )
  await moveSubCategory('Ручной инструмент', 'Секаторы', 'Садовая техника')
  await moveSubCategory(
    'Ручной инструмент',
    'Топоры',
    'Садовая техника',
    'Топоры',
    'topory'
  )
  await moveSubCategory(
    'Ручной инструмент',
    'Стрипперы',
    'Специализированное оборудование'
  )

  await removeSubCategory('Сварка и пайка', 'Фен строительный')
  await removeSubCategory('Шлифовальное оборудование', 'Затирочные машины по бетону')
  await removeSubCategory(
    'Оборудование для бетона',
    'Инструмент для гибки арматуры (Армогибы)'
  )
  await removeSubCategory('Прочее', 'Трубогибы')
  await removeSubCategory('Прочее', 'Ручной инструмент')

  console.log('Category structure fixed')
}

async function renameGenerators() {
  await renameCategory('Электростанции', 'Генераторы', 'generatory')
  await renameSubCategory(
    'Генераторы',
    'Бензиновые электростанции',
    'Бензиновые генераторы',
    'benzinovye_generatory'
  )
  await renameSubCategory(
    'Генераторы',
    'Дизельные электростанции',
    'Дизельные генераторы',
    'dizelnye_generatory'
  )
  await renameSubCategory(
    'Туристический инвентарь',
    'Портативные электростанции',
    'Портативные генераторы',
    'portativnye_generatory'
  )

  console.log('Renamed electrostations to generators')
}

async function exportSubcategories() {
  const subcategories = await prisma.subCategory.findMany({
    orderBy: { name: 'asc' },
    select: {
      name: true,
      id: true
    }
  })

  await fs.writeFile(
    SUBCATEGORIES_PATH,
    JSON.stringify(subcategories, null, 2),
    'utf-8'
  )

  console.log(`Saved ${subcategories.length} subcategories to ${SUBCATEGORIES_PATH}`)
}
