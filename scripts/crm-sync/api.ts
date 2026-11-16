import { parseArgs } from 'node:util'

import type { BookingListResponse } from './bookings/types.js'
import type { CRMInventoryItemResponse, CRMInventoryPageResponse } from './products/types.js'
import type { CRMProductPageResponse } from './sale-products/types.js'

const BASE_URL = 'https://api.rentinhand.ru'

const { values } = parseArgs({
  args: process.argv.slice(2).filter(arg => arg !== '--'),
  options: {
    token: { type: 'string' }
  },
  strict: false
})

const token = values.token

if (!token) {
  console.error('Нужен токен: pnpm crm-sync -- --token <token>')
  process.exit(1)
}

const HEADERS = {
  'Accept': 'application/json, text/plain, */*',
  'Content-Type': 'application/json',
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36',
  'X-Requested-With': 'XMLHttpRequest',
  'Origin': 'https://lk.rentinhand.ru',
  'Referer': 'https://lk.rentinhand.ru/',
  'authorization': `Bearer ${token}`,
  'Cookie': `__ddg1_=eR8vLo7lYE7lrytbsyoM; _ga=GA1.1.174441671.1784986298; _ym_uid=1784986299537557225; _ym_d=1784986299; jwt=${token}; _ga_GG1MS43EZB=GS2.1.s1785414234$o4$g0$t1785414234$j60$l0$h0; _ym_isad=1; rih_api_app_session=eyJpdiI6InlPZGZMbk82aE12Q2Zzbld6d2MwdkE9PSIsInZhbHVlIjoibkM1NUF1SHR3S1NBZmxCYXpMWjFnNlBBOTRMbm9ScUhJTVE0QmFGVEZ2YkYyRTNrbkZWM04rSnhCOGl3WUVnN0wwRWJvRUNWcXBYeXFsdXJ1T3ZWbzVpVUp2KzdjZzZhTlk5YU5IUlBlK1dwZHdJcGtqQVBlWHZySDBJTDVTR0siLCJtYWMiOiIwYmIxYmYyYzNkOWQxY2JmZDdlZjY4OGMyN2Q3MDc5Y2UxZjE2NDNkNjg5OTBkMjEzZjkxMWM0Y2RhZGIzNGI4IiwidGFnIjoiIn0%3D`
}

async function api<T>(path: string, query?: Record<string, string | number | boolean>): Promise<T> {
  const url = new URL(path, BASE_URL)

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, String(value))
    }
  }

  const response = await fetch(url, { headers: HEADERS })

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText} ${path}`)
  }

  return response.json() as Promise<T>
}

interface FetchInventoryParams {
  per_page?: number
  page?: number
  search?: string
  sort_name?: string
  sort_direction?: 'ASC' | 'DESC'
  empty_point_id?: boolean
  with_totals?: number
}

export async function fetchInventoryPage(params: FetchInventoryParams = {}): Promise<CRMInventoryPageResponse> {
  const query = {
    per_page: params.per_page ?? 20,
    page: params.page ?? 1,
    search: params.search ?? '',
    sort_name: params.sort_name ?? 'title',
    sort_direction: params.sort_direction ?? 'ASC',
    empty_point_id: params.empty_point_id ?? false,
    with_totals: params.with_totals ?? 1
  }

  return api<CRMInventoryPageResponse>('/v2/inventory', query)
}

export async function fetchInventoryItem(id: number): Promise<CRMInventoryItemResponse> {
  return api<CRMInventoryItemResponse>(`/v2/inventory/${id}`)
}

interface FetchRentParams {
  per_page?: number
  page?: number
  search?: string
}

interface FetchProductParams {
  per_page?: number
  page?: number
  search?: string
}

export async function fetchProductPage(params: FetchProductParams = {}): Promise<CRMProductPageResponse> {
  return api<CRMProductPageResponse>('/v2/product', {
    per_page: params.per_page ?? 100,
    page: params.page ?? 1,
    search: params.search ?? ''
  })
}

export async function fetchRentPage(params: FetchRentParams = {}): Promise<BookingListResponse> {
  return api<BookingListResponse>('/v2/rent', {
    per_page: params.per_page ?? 100,
    page: params.page ?? 1,
    search: params.search ?? ''
  })
}
