export interface CRMInventoryPageResponse {
  data: Array<{
    id: number
    title: string
    article_number?: string
    rent_number?: string
    qr_code: any
    avatar: string
    another: number
    hidden: number
    parent_id: any
    children_count: number
    is_group: boolean
    state: {
      id: number
      title: string
      const: string
      color: string
      text_color: string
    }
    category?: {
      id: number
      title: string
    }
    point: {
      id: number
      title: string
    }
    prices: Array<{
      id: number
      title: string
      values: Array<{
        id: number
        period: string
        human_period: string
        more_then: string
        price_id: number
        value: number
        sort_id: number
        is_fixed: boolean
        is_final: boolean
      }>
    }>
    buy_price?: number
    children: Array<any>
    is_occupied: any
    count_free_children: any
    active_delivery: any
    updated_at: string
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
    prev: any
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
    total_buy_price: number
    buy_price_filled_count: number
    buy_price_total_count: number
  }
  permission: {
    resource_id: any
    read: number
    write: number
    delete: number
    right: number
  }
}


export interface CRMInventoryItemResponse {
  data: {
    id: number
    title: string
    avatar: string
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
    qr_code: any
    article_number: string
    description: any
    rent_number: string | null
    buy_date: string
    buy_price: number
    amount_rent_sum: any
    cash_deposit: number
    option: Array<{
      title: string
      value: string
    }>
    category: {
      id: number
      title: string
      parent_id: number
      count_inventory: number
      sum_deposit: number
      prices: Array<any>
      discounts: Array<any>
    }
    state: {
      id: number
      title: string
      const: string
      is_system_status: boolean
      color: string
      text_color: string
      is_available_for_rent: boolean
    }
    point?: {
      id: number
      title: string
      email: any
      website: any
      phone: any
      place_text: any
    }
    prices: Array<{
      id: number
      title: string
      values: Array<{
        id: number
        period: string
        human_period: string
        more_then: string
        price_id: number
        value: number
        sort_id: number
        is_fixed: boolean
        is_final: boolean
      }>
    }>
    discounts: Array<any>
    another: number
    children_count: number
    sum_amount_payment: number
    expense_sum: number
    is_group: boolean
    created_at?: string
    updated_at: string
    services: any
    is_occupied: any
    count_free_children: any
    hold_until: any
    is_hold_pending: any
    avatar_sizes: {
      xs: string
      sm: string
      md: string
      xl: string
      xxl: string
      orig: string
    }
  }
}
