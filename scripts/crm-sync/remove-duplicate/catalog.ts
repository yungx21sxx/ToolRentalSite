import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ALIAS_FILE = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  'external-id-aliases.json'
)

export function normalizeName(value: string | null | undefined) {
  return (value ?? '').trim().replace(/\s+/g, ' ').toLowerCase()
}

export function normalizeSku(value: string | null | undefined) {
  const sku = (value ?? '').trim()
  if (!sku || sku === '-')
    return ''
  return sku.toLowerCase()
}

export function catalogKey(name: string | null | undefined, sku: string | null | undefined) {
  return `${normalizeName(name)}|||${normalizeSku(sku)}`
}

export async function loadExternalIdAliases() {
  try {
    const raw = await fs.readFile(ALIAS_FILE, 'utf-8')
    const parsed = JSON.parse(raw) as Record<string, string>
    return new Map(
      Object.entries(parsed).map(([externalId, productId]) => [Number(externalId), productId])
    )
  } catch {
    return new Map<number, string>()
  }
}

export async function saveExternalIdAliases(aliases: Map<number, string>) {
  const data = Object.fromEntries(
    [...aliases.entries()].sort((left, right) => left[0] - right[0])
  )
  await fs.writeFile(ALIAS_FILE, `${JSON.stringify(data, null, 2)}\n`)
}
