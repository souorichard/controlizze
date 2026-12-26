export const NEUTRAL_CATEGORY_COLOR = '#6b7280'

const categoryColorPattern =
  /^(?:var\(--chart-(?:[1-9]|1\d|20)\)|#[\da-fA-F]{3,4}|#[\da-fA-F]{6}|#[\da-fA-F]{8})$/

export function isCategoryColor(color: string) {
  return categoryColorPattern.test(color)
}
