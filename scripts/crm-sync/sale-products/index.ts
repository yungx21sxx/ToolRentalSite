import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { fetchProductPage } from '../api.js'
import { rentalPointsCompare } from '../consts.js'

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url))
const OUTPUT_PATH = path.join(SRC_DIR, 'products.json')
const CATEGORIES_PATH = path.join(SRC_DIR, 'categories.json')

const rentalPointIdByExternalId = new Map(
  rentalPointsCompare.map(point => [point.externalId, point.ourId])
)

interface CategoryFileItem {
  subCategories: Array<{
    id: string
    name: string
  }>
}

interface SaleProductExport {
  externalId: number
  title: string
  sku: string | null
  description: string | null
  price: number
  buyPrice: number
  count: number
  subCategoryId: string
  externalPointId: number | null
  pointTitle: string | null
  rentalPointId: string | null
  createdAt: string
  updatedAt: string
}

function toNumber(value: unknown) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

function subCategoryName(title: string) {
  const name = title.toLowerCase().replaceAll('ё', 'е')

  if (name.includes('алмаз'))
    return 'Алмазные диски и круги'
  if (name.includes('нержав'))
    return 'Отрезные круги по нержавеющей стали'
  if (name.includes('отрезн') && name.includes('камн'))
    return 'Отрезные круги по камню'
  if (name.includes('отрезн') && name.includes('металл'))
    return 'Отрезные круги по металлу'
  if (name.includes('лент') && name.includes('шлиф'))
    return 'Шлифовальные ленты'
  if (name.includes('клеевой') || (name.includes('шлифован') && name.includes('металл')))
    return 'Шлифовальные круги'
  if (name.includes('бумаг'))
    return 'Шлифовальная бумага'
  if (name.includes('треугольн'))
    return 'Абразивы треугольные'
  if (name.includes('шерст') && name.includes('круг'))
    return 'Полировальные круги (шерстяные)'
  if (name.includes('полировальн'))
    return 'Полировальные насадки и губки'
  if (name.includes('франкфурт') || name.includes('камень шлифовальн'))
    return 'Франкфурты и шлифовальные камни'
  if (name.includes('лобзик'))
    return 'Пилки для электролобзика'
  if (name.includes('сабельн'))
    return 'Пилки для сабельной пилы'
  if (name.includes('цеп'))
    return 'Цепи пильные (бензопильные)'
  if (name.includes('нож'))
    return 'Ножи (трапециевидные и сегментированные)'
  if (name.includes('кафел'))
    return 'Сверла по кафелю'
  if (name.includes('сверл'))
    return 'Сверла по металлу'
  if (name.includes('бур'))
    return 'Буры'
  if (name.includes('пассатиж'))
    return 'Пассатижи'
  if (name.includes('бокорез'))
    return 'Бокорезы'
  if (name.includes('тонкогуб'))
    return 'Тонкогубцы (в т.ч. изогнутые и диэлектрические)'
  if (name.includes('отверт'))
    return 'Отвертки'
  if (name.includes('шестигран'))
    return 'Наборы ключей (шестигранные)'
  if (name.includes('рулетк'))
    return 'Рулетки'
  if (name.includes('электрод'))
    return 'Сварочные электроды'
  if (name.includes('проволок'))
    return 'Сварочная проволока'
  if (name.includes('эндоскоп') || name.includes('эдоскоп'))
    return 'Видеоэндоскопы'
  if (name.includes('накачиван'))
    return 'Пистолеты для накачивания шин'
  if (name.includes('поливоч'))
    return 'Поливочные пистолеты-распылители'
  if (name.includes('отпаривател'))
    return 'Отпариватели'
  if (name.includes('пьезо'))
    return 'Пьезоподжиги'
  if (name.includes('щет') && name.includes('дрел'))
    return 'Наборы щёток для дрели'
  if (name.includes('хими'))
    return 'Химия для пылесосов'
  if (name.includes('трактор'))
    return 'Прочие диски (тракторные)'
  if (name.includes('гвозд'))
    return 'Гвозди для монтажного пистолета'
  if (name.includes('мешк'))
    return 'Мешки для пылесосов'
  if (name.includes('горелк') || name.includes('насадка на газовый'))
    return 'Газовые горелки'
  if (name.includes('баллон'))
    return 'Газовые баллоны'

  throw new Error(`Subcategory not matched: ${title}`)
}

async function loadSubCategoryIds() {
  const raw = await fs.readFile(CATEGORIES_PATH, 'utf-8')
  const categories = JSON.parse(raw) as CategoryFileItem[]
  const ids = new Map<string, string>()

  for (const category of categories) {
    for (const subCategory of category.subCategories) {
      ids.set(subCategory.name, subCategory.id)
    }
  }

  return ids
}

async function exportProducts() {
  const subCategoryIds = await loadSubCategoryIds()
  const products: SaleProductExport[] = []
  let page = 1
  let lastPage = 1

  while (page <= lastPage) {
    const response = await fetchProductPage({ page, per_page: 100 })
    lastPage = Math.max(1, response.meta.last_page || 1)
    console.log(`Fetched product page ${page}/${lastPage}`)

    for (const product of response.data) {
      const externalPointId = product.point?.id ?? null
      const categoryName = subCategoryName(product.title)
      const subCategoryId = subCategoryIds.get(categoryName)

      if (!subCategoryId)
        throw new Error(`Subcategory id not found: ${categoryName}`)

      products.push({
        externalId: product.id,
        title: product.title,
        sku: product.artule?.trim() || null,
        description: product.description?.trim() || null,
        price: toNumber(product.price),
        buyPrice: toNumber(product.buy_price),
        count: toNumber(product.count),
        subCategoryId,
        externalPointId,
        pointTitle: product.point?.title ?? null,
        rentalPointId: externalPointId == null
          ? null
          : rentalPointIdByExternalId.get(externalPointId) ?? null,
        createdAt: product.created_at,
        updatedAt: product.updated_at
      })
    }

    page++
  }

  products.sort((left, right) => left.title.localeCompare(right.title, 'ru'))
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(products, null, 2)}\n`)

  const mapped = products.filter(product => product.rentalPointId).length
  const missingPoint = products.filter(product => product.externalPointId == null).length
  console.log(
    `Saved ${products.length} products to ${OUTPUT_PATH}. subcategories=${products.length}, mappedPoints=${mapped}, withoutPoint=${missingPoint}`
  )
}

exportProducts()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
