export type ProductSnapshotActionName = 'Create' | 'Update'

export interface ProductSnapshotRentalPointItem {
  rentalPointId: string
  stockQuantity: number
  isActive: boolean
  saleStock: number
  saleActive: boolean
}

export interface ProductSnapshotPhotoItem {
  photoId: string
  urlMin: string
  urlFull: string
  rotation: number
  position: number
  alive: boolean
}

export interface ProductSnapshotChange {
  label: string
  before: string | null
  after: string | null
  imageBefore: string | null
  imageAfter: string | null
  rentalPointId: string | null
}

export interface ProductSnapshotItem {
  id: string
  createdAt: string
  action: ProductSnapshotActionName
  actorId: string | null
  actorName: string | null
  summary: string
  changes: ProductSnapshotChange[]
  name: string
  SKU: string | null
  InventoryNumber: string | null
  subCategoryId: string
  descriptionHTML: string | null
  deposit: number
  dailyPrice: number
  purchasePrice: number
  forRent: boolean
  forSale: boolean
  salePrice: number
  saleStock: number
  slug: string | null
  photo: string | null
  mock: boolean
  externalId: number | null
  availableIn: ProductSnapshotRentalPointItem[]
  photos: ProductSnapshotPhotoItem[]
}

export interface ProductSnapshotsMeta {
  page: number
  pageSize: number
  total: number
  pageCount: number
}

export interface ProductSnapshotsResponse {
  items: ProductSnapshotItem[]
  meta: ProductSnapshotsMeta
}
