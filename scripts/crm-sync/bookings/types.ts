export interface BookingListResponse {
  data: Array<{
    id: number
    // итоговая сумма, записывай в totalCost
    sum: number
    // итоговая сумма со скидкой, пиши ее в saleTotalCost
    sum_real: number
    // сумма самой скидки, пиши ее в saleAmount
    sum_discount: number
    sum_additional_service: number
    sum_inventory: number
    sum_kit: number
    sum_deposit: number
    sum_product: number
    payed: number
    fine_time: number
    fine_broken: number
    need_calc_breaking: boolean
    need_calc_rent_delay: boolean
    comment: string
    order_number: number
    order_number_text: string
    is_understaffed: boolean
    time_start: string
    time_end: string
    time_fact_end?: string
    open_point: {
      id: number
      title: string
    }
    close_point: {
      id: number
      title: string
    }
    deposit?: {
      id: number
      deposit: {
        id: number
        title: string
        const: string
        is_money: boolean
      }
      sum: number
      is_accepted: boolean
      is_returned: boolean
    }
    // пользователь генерируй и линкуй к брони сразу по данным из этой сущности
    human: {
      // этот id записывай в externalId
      id: number
      number: number
      address: any
      comment: any
      black_list: number
      is_legal_entity: boolean
      source_attraction?: {
        id: number
        title: string
        const: string
      }

      human: {
        id: number
        avatar: any
        avatar_fio: string
        guid: string
        male: any
        fio: string
        // ФИО это 3 поля снизу
        name: string
        surname: string
        patro?: string
        short_fio: string
        number: string
      }
      company: any
      contacts: Array<{
        id: number
        // тут лежит номер телефона пользователя, бери его от сюда
        value: string
        contact_type: {
          id: number
          title: string
          const: string
        }
      }>
      has_contract: boolean
      has_deposit: boolean
      avatar: any
    }
    admin_user: {
      id: number
      avatar: any
      avatar_fio: string
      guid: string
      male: number
      fio: string
      name: string
      surname: string
      patro: string
      short_fio: string
      number: any
    }

    rent_state: {
      // на основе этого id нужно назначать статусы брони у нас в бд. Маппинг (наш enum статуса/внешний id) в bookingStatusCompare
      id: number
      title: string
      const: string
      color: any
      text_color: any
    }
    currency: any
    inventories: Array<{
      id: number
      // этот id соответвует externalId у нас на товара, прилинковывай товары к брони по нему
      inventory_id: number
      count: number
      is_group: boolean
      resource_id: number
      inventory: {
        id: number
        title: string
        avatar: any
        article_number?: string
        description?: string
        rent_number?: string
        category: any
        state: {
          id: number
          title: string
          const: string
          color: string
          text_color: string
        }
        prices: Array<any>
        another: number
        children_count: number
        is_group: boolean
        media: Array<any>
      }
      replace_inventory_id: any
      sum: number
      sum_one: number
      sum_inventory: number
      sum_broken: number
      sum_service: number
      sum_discount: number
      sum_total: number
      sum_amount_payment: number
      brokens: Array<any>
    }>
    kits: Array<any>
    // это наша таблица extraServices, пиши в нее данные от сюда, их id игнорируй
    additional_services: Array<{
      id: number
      additional_service: {
        id: number
        // тупо эти 2 поля записывай
        title: string
        price: number
      }
      count: number
    }>
    discounts: Array<{
      id: number
      discount_id?: number
      discount?: {
        id: number
        title: string
        value: number
        discount_type_id: number
        is_discount: boolean
        limits: any
        time_start: any
        time_duration: any
        promocode: string
      }
      resource_id: number
      limits: number
      sum: number
    }>
    payments: Array<{
      id: number
      date: string
      value: number
      resource_id: number
      pay_type: {
        id: number
        title: string
        const: string
      }
    }>
    products: Array<{
      id: number
      product: {
        id: number
        title: string
        avatar: any
        count: number
      }
      count: number
    }>
    fdoc_documents: Array<any>
    created_at: string
    updated_at: string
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
    // бери от сюда последнюю страницу и перебирай их по очереди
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
    resource_id: any
    read: number
    write: number
    delete: number
    right: number
  }
}
