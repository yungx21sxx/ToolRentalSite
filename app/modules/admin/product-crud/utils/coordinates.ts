type CoordinatePairResult = {
  ok: false
  error: string
} | {
  ok: true
  lat: number | null
  lng: number | null
}

export function readCoordinatePair(lat: string, lng: string): CoordinatePairResult {
  const latitude = parseCoordinate(lat)
  const longitude = parseCoordinate(lng)

  if (Number.isNaN(latitude) || Number.isNaN(longitude)) {
    return { ok: false, error: 'Координаты указаны некорректно.' }
  }

  if ((latitude === null) !== (longitude === null)) {
    return { ok: false, error: 'Укажите широту и долготу вместе.' }
  }

  return {
    ok: true,
    lat: latitude,
    lng: longitude
  }
}

function parseCoordinate(value: string) {
  const normalized = value.trim().replace(',', '.')

  if (!normalized) {
    return null
  }

  const number = Number(normalized)
  return Number.isFinite(number) ? number : Number.NaN
}
