import type {
  ProductSnapshotActionName,
  ProductSnapshotChange,
  ProductSnapshotRentalPointItem
} from '#shared/types/admin/response/product-snapshots.response'

const priceFormatter = new Intl.NumberFormat('ru-RU')

export interface SnapshotDiffPhoto {
  photoId: string
  urlMin: string
  rotation: number
  position: number
}

export interface SnapshotDiffState {
  action: ProductSnapshotActionName
  name: string
  SKU: string | null
  InventoryNumber: string | null
  subCategoryId: string
  subCategoryLabel: string | null
  descriptionHTML: string | null
  deposit: number
  dailyPrice: number
  purchasePrice: number
  forRent: boolean
  forSale: boolean
  salePrice: number
  saleStock: number
  slug: string | null
  availableIn: ProductSnapshotRentalPointItem[]
  photos: SnapshotDiffPhoto[]
}

function money(value: number) {
  return `${priceFormatter.format(value)} ₽`
}

function boolLabel(value: boolean) {
  return value ? 'Да' : 'Нет'
}

function textOrNull(value: string | null | undefined) {
  const text = value?.trim()

  return text || null
}

function plainDescription(value: string | null) {
  if (!value) {
    return null
  }

  const text = value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

  if (!text) {
    return null
  }

  return text.length > 80 ? `${text.slice(0, 80)}…` : text
}

function change(
  label: string,
  before: string | null,
  after: string | null,
  extra?: Partial<ProductSnapshotChange>
): ProductSnapshotChange {
  return {
    label,
    before,
    after,
    imageBefore: extra?.imageBefore ?? null,
    imageAfter: extra?.imageAfter ?? null,
    rentalPointId: extra?.rentalPointId ?? null
  }
}

function pushText(
  changes: ProductSnapshotChange[],
  label: string,
  before: string | null,
  after: string | null
) {
  if (before === after) {
    return
  }

  changes.push(change(label, before, after))
}

function pointLine(point: ProductSnapshotRentalPointItem) {
  const rent = `аренда ${point.stockQuantity}${point.isActive ? '' : ' · выкл'}`
  const sale = `продажа ${point.saleStock}${point.saleActive ? '' : ' · выкл'}`

  return `${rent} · ${sale}`
}

function pushPointChanges(
  changes: ProductSnapshotChange[],
  current: ProductSnapshotRentalPointItem[],
  previous: ProductSnapshotRentalPointItem[]
) {
  const previousById = new Map(previous.map(point => [point.rentalPointId, point]))
  const currentIds = new Set(current.map(point => point.rentalPointId))

  for (const point of current) {
    const before = previousById.get(point.rentalPointId)

    if (!before) {
      changes.push(change(point.rentalPointId, null, pointLine(point), {
        rentalPointId: point.rentalPointId
      }))
      continue
    }

    const id = point.rentalPointId

    if (before.stockQuantity !== point.stockQuantity) {
      changes.push(change(`${id}: остаток аренды`, String(before.stockQuantity), String(point.stockQuantity), {
        rentalPointId: id
      }))
    }

    if (before.isActive !== point.isActive) {
      changes.push(change(`${id}: аренда`, boolLabel(before.isActive), boolLabel(point.isActive), {
        rentalPointId: id
      }))
    }

    if (before.saleStock !== point.saleStock) {
      changes.push(change(`${id}: остаток продажи`, String(before.saleStock), String(point.saleStock), {
        rentalPointId: id
      }))
    }

    if (before.saleActive !== point.saleActive) {
      changes.push(change(`${id}: продажа`, boolLabel(before.saleActive), boolLabel(point.saleActive), {
        rentalPointId: id
      }))
    }
  }

  for (const point of previous) {
    if (currentIds.has(point.rentalPointId)) {
      continue
    }

    changes.push(change(point.rentalPointId, pointLine(point), null, {
      rentalPointId: point.rentalPointId
    }))
  }
}

function pushPhotoChanges(
  changes: ProductSnapshotChange[],
  current: SnapshotDiffPhoto[],
  previous: SnapshotDiffPhoto[]
) {
  const previousById = new Map(previous.map(photo => [photo.photoId, photo]))
  const currentIds = new Set(current.map(photo => photo.photoId))

  for (const photo of current) {
    const before = previousById.get(photo.photoId)

    if (!before) {
      changes.push(change('Добавлено фото', null, null, {
        imageAfter: photo.urlMin
      }))
      continue
    }

    if (before.position !== photo.position) {
      changes.push(change('Порядок фото', `Позиция ${before.position + 1}`, `Позиция ${photo.position + 1}`, {
        imageBefore: before.urlMin,
        imageAfter: photo.urlMin
      }))
    }

    if (before.rotation !== photo.rotation) {
      changes.push(change('Поворот фото', `${before.rotation}°`, `${photo.rotation}°`, {
        imageBefore: before.urlMin,
        imageAfter: photo.urlMin
      }))
    }
  }

  for (const photo of previous) {
    if (currentIds.has(photo.photoId)) {
      continue
    }

    changes.push(change('Удалено фото', null, null, {
      imageBefore: photo.urlMin
    }))
  }
}

function buildSummary(changes: ProductSnapshotChange[]) {
  if (!changes.length) {
    return 'Поля не менялись'
  }

  const added = changes.filter(item => item.label === 'Добавлено фото').length
  const removed = changes.filter(item => item.label === 'Удалено фото').length
  const parts: string[] = []

  if (added === 1) {
    parts.push('добавлено фото')
  } else if (added > 1) {
    parts.push(`добавлено ${added} фото`)
  }

  if (removed === 1) {
    parts.push('удалено фото')
  } else if (removed > 1) {
    parts.push(`удалено ${removed} фото`)
  }

  for (const item of changes) {
    if (item.label === 'Добавлено фото' || item.label === 'Удалено фото') {
      continue
    }

    parts.push(item.label)
  }

  if (parts.length > 3) {
    return `${changes.length} изменений`
  }

  return parts.join(', ')
}
function emptySnapshot(): SnapshotDiffState {
  return {
    action: 'Update',
    name: '',
    SKU: null,
    InventoryNumber: null,
    subCategoryId: '',
    subCategoryLabel: null,
    descriptionHTML: null,
    deposit: 0,
    dailyPrice: 0,
    purchasePrice: 0,
    forRent: false,
    forSale: false,
    salePrice: 0,
    saleStock: 0,
    slug: null,
    availableIn: [],
    photos: []
  }
}

function categoryLabel(state: SnapshotDiffState, labels: Map<string, string>) {
  return state.subCategoryLabel || labels.get(state.subCategoryId) || state.subCategoryId || null
}

export function buildSnapshotDiff(
  current: SnapshotDiffState,
  previous: SnapshotDiffState | null,
  subCategoryLabels: Map<string, string>
) {
  if (!previous && current.action === 'Create') {
    const changes = [change('Товар создан', null, null)]

    return {
      changes,
      summary: 'Товар создан'
    }
  }

  const baseline = previous ?? emptySnapshot()
  const changes: ProductSnapshotChange[] = []
  const currentCategory = categoryLabel(current, subCategoryLabels)
  const previousCategory = categoryLabel(baseline, subCategoryLabels)

  pushText(changes, 'Название', textOrNull(baseline.name), textOrNull(current.name))
  pushText(changes, 'Артикул', textOrNull(baseline.SKU), textOrNull(current.SKU))
  pushText(changes, 'Инв. номер', textOrNull(baseline.InventoryNumber), textOrNull(current.InventoryNumber))
  pushText(changes, 'Категория', previousCategory, currentCategory)
  pushText(changes, 'Описание', plainDescription(baseline.descriptionHTML), plainDescription(current.descriptionHTML))
  pushText(changes, 'Залог', money(baseline.deposit), money(current.deposit))
  pushText(changes, 'Суточная цена', money(baseline.dailyPrice), money(current.dailyPrice))
  pushText(changes, 'Закупочная', money(baseline.purchasePrice), money(current.purchasePrice))
  pushText(changes, 'Для аренды', boolLabel(baseline.forRent), boolLabel(current.forRent))
  pushText(changes, 'Для продажи', boolLabel(baseline.forSale), boolLabel(current.forSale))
  pushText(changes, 'Цена продажи', money(baseline.salePrice), money(current.salePrice))
  pushText(changes, 'Остаток продажи', String(baseline.saleStock), String(current.saleStock))
  pushText(changes, 'Slug', textOrNull(baseline.slug), textOrNull(current.slug))
  pushPointChanges(changes, current.availableIn, baseline.availableIn)
  pushPhotoChanges(changes, current.photos, baseline.photos)

  return {
    changes,
    summary: buildSummary(changes)
  }
}
