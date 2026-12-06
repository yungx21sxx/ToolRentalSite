import type { Prisma } from '../../prisma/generated/client'
import type { CatalogCategoriesFetchDto } from '../../shared/types/client/dto/catalog-fetch.dto'

export function getCatalogInventoryWhere(dto: CatalogCategoriesFetchDto): Prisma.ProductRentalPointWhereInput {
  const rentalPointId = dto.rentalPointId?.trim()

  return {
    isActive: true,
    stockQuantity: { gt: 0 },
    ...(dto.orderType === 'delivery' || !rentalPointId ? {} : { rentalPointId })
  }
}

export function getCatalogAvailabilityWhere(dto: CatalogCategoriesFetchDto): Prisma.ProductWhereInput {
  return {
    availableIn: {
      some: getCatalogInventoryWhere(dto)
    }
  }
}
