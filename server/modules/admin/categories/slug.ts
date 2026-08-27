import { prisma } from '#server/shared/prisma'

export function transliterateToSlug(value: string) {
  const dictionary: Record<string, string> = {
    а: 'a',
    б: 'b',
    в: 'v',
    г: 'g',
    д: 'd',
    е: 'e',
    ё: 'e',
    ж: 'zh',
    з: 'z',
    и: 'i',
    й: 'y',
    к: 'k',
    л: 'l',
    м: 'm',
    н: 'n',
    о: 'o',
    п: 'p',
    р: 'r',
    с: 's',
    т: 't',
    у: 'u',
    ф: 'f',
    х: 'h',
    ц: 'cz',
    ч: 'ch',
    ш: 'sh',
    щ: 'shh',
    ъ: '',
    ы: 'y',
    ь: '',
    э: 'e',
    ю: 'yu',
    я: 'ya'
  }

  const transliterated = value
    .toLowerCase()
    .split('')
    .map((char) => {
      if (dictionary[char]) {
        return dictionary[char]
      }

      if (/[a-z0-9]/.test(char)) {
        return char
      }

      return ' '
    })
    .join('')

  const slug = transliterated
    .trim()
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')

  return slug || 'category'
}

export async function createUniqueCategorySlug(name: string) {
  const baseSlug = transliterateToSlug(name)
  const existingCategories = await prisma.category.findMany({
    where: {
      slug: {
        startsWith: baseSlug
      }
    },
    select: {
      slug: true
    }
  })

  const usedSlugs = new Set(existingCategories.map(category => category.slug))

  if (!usedSlugs.has(baseSlug)) {
    return baseSlug
  }

  let suffix = 2

  while (usedSlugs.has(`${baseSlug}_${suffix}`)) {
    suffix += 1
  }

  return `${baseSlug}_${suffix}`
}

export async function createUniqueSubCategorySlug(categoryId: string, name: string) {
  const baseSlug = transliterateToSlug(name)
  const existingSubCategories = await prisma.subCategory.findMany({
    where: {
      categoryId,
      slug: {
        startsWith: baseSlug
      }
    },
    select: {
      slug: true
    }
  })

  const usedSlugs = new Set(existingSubCategories.map(subCategory => subCategory.slug))

  if (!usedSlugs.has(baseSlug)) {
    return baseSlug
  }

  let suffix = 2

  while (usedSlugs.has(`${baseSlug}_${suffix}`)) {
    suffix += 1
  }

  return `${baseSlug}_${suffix}`
}
