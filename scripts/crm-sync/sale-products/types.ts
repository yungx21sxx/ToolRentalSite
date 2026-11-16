export interface CRMProductPageResponse {
  data: Array<{
    id: number
    title: string
    avatar: string
    description?: string
    count: number
    buy_date: unknown
    buy_price: number
    artule?: string
    price: number
    point?: {
      id: number
      title: string
      email: unknown
      website: unknown
      phone?: string
      place_text: unknown
    }
    category: unknown
    discounts: Array<unknown>
    created_at: string
    updated_at: string
    media: Array<{
      id: number
      media_id: number
      format: string
      order_id: number
      src: string
      full_src: string
      dict_id: number
      media_resource_id: number
      sizes: {
        xs: string
        sm: string
        md: string
        xl: string
        xxl: string
        orig: string
      }
    }>
    avatar_sizes?: {
      xs: string
      sm: string
      md: string
      xl: string
      xxl: string
      orig: string
    }
  }>
  links: {
    first: string
    last: string
    prev: unknown
    next: string
  }
  meta: {
    current_page: number
    from: number
    last_page: number
    links: Array<{
      url?: string
      label: string
      active: boolean
    }>
    path: string
    per_page: number
    to: number
    total: number
    version: string
    version_number: number
  }
  permission: {
    resource_id: unknown
    read: number
    write: number
    delete: number
    right: number
  }
}
