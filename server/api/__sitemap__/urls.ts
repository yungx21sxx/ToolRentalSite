import type { SitemapUrlInput } from '#sitemap/types'

import { prisma } from '~~/server/shared/prisma'
import { defineSitemapEventHandler } from '#sitemap/server'

export default defineSitemapEventHandler(async () => {
  const categories = await prisma.category.findMany({
    where: {
      subCategories: {
        some: {
          products: {
            some: {}
          }
        }
      }
    },
    select: {
      slug: true,
      subCategories: {
        where: {
          products: {
            some: {}
          }
        },
        select: {
          slug: true
        }
      }
    }
  })

  const lastmod = new Date()
  const urls: SitemapUrlInput[] = [
    {
      loc: '/',
      lastmod,
      changefreq: 'weekly',
      priority: 1,
      _sitemap: 'pages'
    },
    {
      loc: '/catalog',
      lastmod,
      changefreq: 'weekly',
      priority: 0.7,
      _sitemap: 'pages'
    },
    {
      loc: '/contacts',
      lastmod,
      changefreq: 'weekly',
      priority: 0.7,
      _sitemap: 'pages'
    },
    {
      loc: '/rental-terms',
      lastmod,
      changefreq: 'weekly',
      priority: 0.7,
      _sitemap: 'pages'
    },
    ...categories.map<SitemapUrlInput>(category => ({
      loc: `/catalog/${category.slug}`,
      lastmod,
      changefreq: 'weekly',
      priority: 0.5,
      _sitemap: 'pages'
    })),
    ...categories.flatMap<SitemapUrlInput>(category => category.subCategories.map<SitemapUrlInput>(subCategory => ({
      loc: `/catalog/${category.slug}/${subCategory.slug}`,
      lastmod,
      changefreq: 'weekly',
      priority: 0.4,
      _sitemap: 'pages'
    })))
  ]

  return urls
})
