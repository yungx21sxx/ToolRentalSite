import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { transliterateToSlug } from '../../../shared/utils/slug.js'
import { prisma } from '../prisma.js'

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url))
const OUTPUT_PATH = path.join(SRC_DIR, 'categories.json')

interface SaleSubCategory {
  name: string
}

interface SaleCategoryGroup {
  name: string
  create?: boolean
  subCategories: SaleSubCategory[]
}

interface CreatedSubCategory {
  id: string
  name: string
}

interface CreatedCategory {
  id: string
  name: string
  subCategories: CreatedSubCategory[]
}

const groups: SaleCategoryGroup[] = [
  {
    name: 'Режущий инструмент и расходники',
    create: true,
    subCategories: [
      { name: 'Алмазные диски и круги' },
      { name: 'Отрезные круги по металлу' },
      { name: 'Отрезные круги по камню' },
      { name: 'Отрезные круги по нержавеющей стали' },
      { name: 'Пилки для электролобзика' },
      { name: 'Пилки для сабельной пилы' },
      { name: 'Цепи пильные (бензопильные)' },
      { name: 'Ножи (трапециевидные и сегментированные)' }
    ]
  },
  {
    name: 'Шлифовальное оборудование',
    subCategories: [
      { name: 'Шлифовальная бумага' },
      { name: 'Абразивы треугольные' },
      { name: 'Полировальные насадки и губки' },
      { name: 'Полировальные круги (шерстяные)' },
      { name: 'Франкфурты и шлифовальные камни' },
      { name: 'Шлифовальные ленты' },
      { name: 'Шлифовальные круги' }
    ]
  },
  {
    name: 'Электроинструменты',
    subCategories: [
      { name: 'Сверла по металлу' },
      { name: 'Сверла по кафелю' },
      { name: 'Буры' }
    ]
  },
  {
    name: 'Ручной инструмент',
    subCategories: [
      { name: 'Пассатижи' },
      { name: 'Бокорезы' },
      { name: 'Тонкогубцы (в т.ч. изогнутые и диэлектрические)' },
      { name: 'Отвертки' },
      { name: 'Наборы ключей (шестигранные)' },
      { name: 'Рулетки' }
    ]
  },
  {
    name: 'Сварка и пайка',
    subCategories: [
      { name: 'Сварочные электроды' },
      { name: 'Сварочная проволока' }
    ]
  },
  {
    name: 'Прочее',
    subCategories: [
      { name: 'Видеоэндоскопы' },
      { name: 'Пистолеты для накачивания шин' },
      { name: 'Поливочные пистолеты-распылители' },
      { name: 'Отпариватели' },
      { name: 'Пьезоподжиги' },
      { name: 'Наборы щёток для дрели' },
      { name: 'Химия для пылесосов' },
      { name: 'Прочие диски (тракторные)' },
      { name: 'Гвозди для монтажного пистолета' },
      { name: 'Газовые баллоны' },
      { name: 'Мешки для пылесосов' },
      { name: 'Газовые горелки' }
    ]
  }
]

async function uniqueSlug(base: string, taken: Set<string>) {
  let slug = base || 'category'
  let index = 2

  while (taken.has(slug)) {
    slug = `${base}_${index}`
    index++
  }

  taken.add(slug)
  return slug
}

async function ensureCategory(name: string, create: boolean, takenSlugs: Set<string>) {
  const existing = await prisma.category.findFirst({
    where: { name },
    select: { id: true, name: true }
  })

  if (existing)
    return { category: existing, created: false }
  if (!create)
    throw new Error(`Category not found: ${name}`)

  const category = await prisma.category.create({
    data: {
      name,
      slug: await uniqueSlug(transliterateToSlug(name), takenSlugs)
    },
    select: { id: true, name: true }
  })

  return { category, created: true }
}

async function ensureSubCategory(
  categoryId: string,
  name: string,
  takenSlugs: Set<string>
) {
  const existing = await prisma.subCategory.findFirst({
    where: { categoryId, name },
    select: { id: true, name: true }
  })

  if (existing)
    return { subCategory: existing, created: false }

  const subCategory = await prisma.subCategory.create({
    data: {
      name,
      slug: await uniqueSlug(transliterateToSlug(name), takenSlugs),
      categoryId
    },
    select: { id: true, name: true }
  })

  return { subCategory, created: true }
}

async function createSaleCategories() {
  const [categories, subCategories] = await Promise.all([
    prisma.category.findMany({ select: { slug: true } }),
    prisma.subCategory.findMany({ select: { slug: true } })
  ])
  const takenSlugs = new Set([
    ...categories.map(category => category.slug),
    ...subCategories.map(subCategory => subCategory.slug)
  ])

  const created: CreatedCategory[] = []
  let createdCategories = 0
  let createdSubCategories = 0

  for (const group of groups) {
    const { category, created: categoryCreated } = await ensureCategory(
      group.name,
      Boolean(group.create),
      takenSlugs
    )
    if (categoryCreated)
      createdCategories++

    const subCategoryList: CreatedSubCategory[] = []

    for (const subCategory of group.subCategories) {
      const saved = await ensureSubCategory(category.id, subCategory.name, takenSlugs)
      if (saved.created)
        createdSubCategories++

      subCategoryList.push({
        id: saved.subCategory.id,
        name: saved.subCategory.name
      })
    }

    created.push({
      id: category.id,
      name: category.name,
      subCategories: subCategoryList
    })
  }

  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(created, null, 2)}\n`)
  console.log(
    `Created categories=${createdCategories}, subcategories=${createdSubCategories}. Saved ${OUTPUT_PATH}`
  )
}

createSaleCategories()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
