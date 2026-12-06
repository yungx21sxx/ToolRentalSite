export interface UserListResponse {
  data: Array<{
    id: number
    number: number
    address?: string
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
      is_admin: boolean
      is_client: boolean
      is_director: boolean
      is_employee: boolean
      male: any
      fio: string
      name: string
      surname: string
      patro: string
      short_fio: string
      number: string
      sms_flag: boolean
      birthday?: string
      user_id: any
    }
    company: any
    contacts: Array<{
      id: number
      value: string
      contact_type: {
        id: number
        title: string
        const: string
      }
    }>
    discounts: Array<any>
    debts: number
    has_contract: boolean
    has_deposit: boolean
    avatar: string
    media: Array<any>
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
  }
  permission: {
    resource_id: any
    read: number
    write: number
    delete: number
    right: number
  }
}
