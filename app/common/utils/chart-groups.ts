export function groupSequentialItemsByLimit<T>(items: T[], maxItems: number) {
  if (maxItems <= 0 || items.length <= maxItems) {
    return items.map(item => [item])
  }

  const chunkSize = Math.ceil(items.length / maxItems)
  const groups: T[][] = []

  for (let index = 0; index < items.length; index += chunkSize) {
    groups.push(items.slice(index, index + chunkSize))
  }

  return groups
}

export function buildGroupedChartLabel(startLabel: string, endLabel: string) {
  return startLabel === endLabel
    ? startLabel
    : `${startLabel} - ${endLabel}`
}
