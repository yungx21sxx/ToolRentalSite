---
name: Shop sale architecture
overview: Режим сайта — поле mode в app/common/stores/site.ts. Это единственный источник истины. Каталог, карточка, корзина и главная остаются теми же модулями и читают mode. Модули shop-catalog, shop-product, shop-home и shop-cart не заводятся.
todos:
  - id: schema-channel
    content: Добавить на Product флаги каналов, salePrice, saleStock, slug; модели SaleOrder и SaleOrderItem; фильтр forRent в текущих арендных выборках
    status: completed
  - id: shop-public
    content: "Те же модули catalog, product и main-page читают site.mode: витрина продаж, карточка по uuid, SEO канала"
    status: completed
  - id: shop-checkout
    content: Тот же модуль cart читает site.mode; отдельные cookie корзины и избранного; checkout покупки без дат и залога; вкладка покупок в lk; CRM sale-orders
    status: completed
  - id: staff-schedule
    content: Модели Employee и Shift, модуль admin/schedule и тонкая страница /admin/schedule
    status: completed
  - id: delivery-quote
    content: UI и composable доставки в app/common, серверный расчёт в server/modules/delivery, цитата в обеих корзинах
    status: completed
isProject: false
---

# Продажа, график смен и доставка

На Nuxt Layers приложение на этом этапе не переводится. Платежи и прочие интеграции третьего этапа садятся в уже существующие `app/modules` и `server/modules` и в общий код `app/common`. Новый клиентский модуль на каждый канал не создаётся.

## Источник истины

Единственный источник режима работы сайта — `mode: 'rent' | 'sale'` в [app/common/stores/site.ts](app/common/stores/site.ts). Он лежит в том же cookie `site`, что и выбранный пункт проката. Отдельного стора `commerce-mode` нет.

Шапка, каталог, карточка товара, корзина, избранное, поиск и футер читают этот стор. Они не выбирают канал по имени файла страницы и не заводят вторую копию модуля.

Переключатель «Аренда / Магазин» вызывает `setMode`:

1. Сначала записывает `mode`. Экран, который от него зависит, меняет состояние сразу: форма, цены, ссылки корзины и избранного, бейджи.
2. Потом переписывает адрес. `sale` дописывает префикс `/shop` (`/` становится `/shop`), `rent` этот префикс снимает. Query сохраняется. С карточки остаётся тот же `uuid`: `/product/:uuid` и `/shop/product/:uuid`.
3. Прямой заход по ссылке после навигации выравнивает стор с адресом. Это делает [app/plugins/site-mode.ts](app/plugins/site-mode.ts): путь с `/shop` пишет `sale`, остальные пути пишут `rent`. Пока стор и адрес на мгновение расходятся, на экране то, что уже лежит в сторе.

```mermaid
flowchart TB
  switcher[Переключатель Аренда или Магазин]
  siteStore["site.mode"]
  switcher -->|сначала запись| siteStore
  switcher -->|потом префикс /shop| url[Адрес]
  siteStore --> header[Шапка]
  siteStore --> catalog[modules/catalog]
  siteStore --> product[modules/product]
  siteStore --> cart[modules/cart]
  siteStore --> home[modules/main-page]
  header --> rentLinks["/cart и /favorites"]
  header --> saleLinks["/shop/cart и /shop/favorites"]
```

Админский переключатель «Аренда / Продажи» на карточке локальный. Он меняет только сводку броней и заказов и `site.mode` не трогает.

## Те же модули

Публичный сайт разрезан по фичам. Страница — оболочка и монтирует уже существующий модуль. Ветка `rent | sale` живёт внутри этого модуля и читает `site.mode`. Модулей `shop-home`, `shop-catalog`, `shop-product`, `shop-cart` нет.

- [app/pages/index.vue](app/pages/index.vue) и [app/pages/shop/index.vue](app/pages/shop/index.vue) монтируют [app/modules/main-page](app/modules/main-page). Тексты, ссылки и SEO смотрят на `site.mode`.
- [app/pages/catalog](app/pages/catalog) и [app/pages/shop/catalog](app/pages/shop/catalog) монтируют [app/modules/catalog](app/modules/catalog). В аренде есть даты, пункт и цена за сутки. В продаже их нет: разовая цена, остаток `saleStock`, ссылки на `/shop/catalog/**` и `/shop/product/:uuid`.
- [app/pages/product/[uuid].vue](app/pages/product/[uuid].vue) и [app/pages/shop/product/[uuid].vue](app/pages/shop/product/[uuid].vue) монтируют [app/modules/product](app/modules/product). `sale` показывает форму покупки, иначе форму аренды. Оба адреса используют один `uuid`.
- [app/pages/cart.vue](app/pages/cart.vue) и [app/pages/shop/cart.vue](app/pages/shop/cart.vue) монтируют [app/modules/cart](app/modules/cart). В аренде даты и залог, в покупке их нет.

Направление зависимостей прежнее. Фичевый модуль импортирует только `app/common` и `shared`. Модуль не импортирует другой модуль. `app/common` не импортирует модули.

```mermaid
flowchart TB
  pages[app/pages и app/pages/shop]
  catalog[modules/catalog]
  product[modules/product]
  cart[modules/cart]
  home[modules/main-page]
  common[app/common]
  siteStore[site.mode]
  pages --> catalog
  pages --> product
  pages --> cart
  pages --> home
  catalog --> common
  product --> common
  cart --> common
  home --> common
  common --> siteStore
```

Общее для обоих каналов остаётся в `app/common`: галерея, HTML-описание, карточка товара, сборщики путей. Карточка читает `site.mode`: в аренде цена за сутки и ссылка `/product/:uuid`, в продаже разовая цена и ссылка `/shop/product/:uuid`.

## Граница данных

В [prisma/schema.prisma](prisma/schema.prisma) товар остаётся одной записью. `purchasePrice` — себестоимость, её не используем как цену витрины. `ProductRentalPoint.stockQuantity` остаётся складским остатком аренды.

Поля канала:

- `forRent` (по умолчанию `true`) и `forSale` (по умолчанию `false`)
- `salePrice`, `saleStock` — цена и остаток продажи, отдельные от аренды
- `slug` `@unique` — поле товара, адресом карточки не является

Выборки фильтруются по флагу канала, который просит экран из `site.mode`: аренда только `forRent`, магазин только `forSale`. Title, цена и schema.org `Offer` зависят от режима. Canonical указывает на текущий адрес. Связь каналов на карточке — плашка со ссылкой на второй URL и тем же `uuid`. Общей корзины нет.

Заказ покупки — отдельные `SaleOrder` и `SaleOrderItem`, не `Booking`. У покупки нет дат, залога и статусов просрочки. Статусы: `SiteRequest`, `Confirmed`, `Completed`, `Cancelled`. Оформление списывает только `saleStock`.

Категории общие (`Category` / `SubCategory`). В сайтмапе и в сайдбаре категория попадает в аренду, только если в ней есть `forRent`, и в магазин — только если есть `forSale`.

## Адреса

Префикс `/shop` нужен, чтобы slug категории не столкнулся со служебными страницами. Это адреса, а не отдельные приложения.

- `/` и `/shop` — главная, один модуль `main-page`
- `/catalog/**` и `/shop/catalog/**` — один модуль `catalog`
- `/product/:uuid` и `/shop/product/:uuid` — один модуль `product`
- `/cart`, `/favorites`, `/checkout` и `/shop/cart`, `/shop/favorites`, `/shop/checkout` — один модуль `cart`. Служебные страницы `noindex`, в `robots` disallow

## Что меняет mode внутри модуля

Главная. Каркас секций один: hero, категории, преимущества, шаги, контакты. В `sale` тексты про покупку, категории только с `forSale`, ссылки на `/shop/catalog/:categorySlug`. В `rent` тексты и ссылки аренды не меняются.

Каталог. Стор каталога знает текущий `site.mode` и ходит в выборку этого канала. В продаже нет `startDate`, `endDate`, `orderType`, `rentalPointId`.

Карточка. В аренде форма бронирования. Если товар `forSale`, под пунктами проката плашка: цена выкупа, остаток продажи, где купить, кнопка на `/shop/product/:uuid`. В продаже форма «Купить»: количество, `saleStock`, корзина и избранное продаж. Если товар `forRent`, такая же плашка с суточной ценой и кнопкой на `/product/:uuid`.

Корзина и шапка. Две cookie, потому что это разные заказы, не потому что два модуля:

- `rent` — `cart` и `favorites`, ссылки `/cart` и `/favorites`, бейдж — сумма количеств
- `sale` — `shop-cart` и `shop-favorites`, ссылки `/shop/cart` и `/shop/favorites`

[NavigationMenu.vue](app/common/ui/menu/components/NavigationMenu.vue) и [MobileMenuSlideover.vue](app/common/ui/menu/components/MobileMenuSlideover.vue) читают `site.mode` и берут ссылку и счётчик своего канала.

SEO остаётся в composable того же модуля. В продаже title и description со словом «купить», `Offer.price` = `salePrice`, наличие из `saleStock`. Sitemap добавляет `/shop`, категории магазина и `/shop/product/:uuid`. Арендный sitemap ограничен товарами `forRent`.

## Корзина, оформление, ЛК, CRM

Оформление покупки вызывает серверный checkout из того же модуля `cart`, когда `site.mode === 'sale'`. Клиент, телефон, самовывоз или доставка, сумма = товары + доставка, без залога. Заявка создаёт `SaleOrder`.

ЛК сейчас собран целиком в [app/pages/lk.vue](app/pages/lk.vue). Список аренд переезжает в `app/modules/lk`, страница остаётся вкладками. «Мои аренды» ходят в `GET /api/lk/orders`. «Мои покупки» — в `GET /api/lk/purchases`.

Админка остаётся набором фич в `app/modules/admin`. Эти фичи не импортируют друг друга.

- поля продажи добавляются в существующий `admin/product-crud`, вторая форма товара не заводится
- заказы покупки — модули `admin/sale-orders` и `admin/sale-order-crud`, страницы `app/pages/admin/sale-orders/**` только монтируют таблицу или форму
- брони и их статусы не меняются

## График сотрудников

Только CRM, без публичных страниц. Модели `Employee` (имя, телефон, активность, точки `RentalPoint`) и `Shift` (сотрудник, точка, начало, конец). Клиентская фича — `app/modules/admin/schedule`, страница [app/pages/admin/schedule.vue](app/pages/admin/schedule.vue) задаёт admin-layout и монтирует календарь модуля. Сервер — `server/modules/admin/schedule`. Роль `User` / `Admin` не расширяется: сотрудники графика не являются учётками сайта.

## Доставка

На клиенте доставка — часть `app/common`: `app/common/ui/delivery` и composable цитаты. Модуль `cart` импортирует её оттуда и ходит в `/api/delivery` через `app/common/api`. Отдельного клиентского модуля доставки нет. Ключ Яндекса только в `runtimeConfig`.

Серверный расчёт — `server/modules/delivery`. Его вызывают обработчики `/api/delivery` и оформление обоих заказов.

- подсказки адреса: Geosuggest
- координаты пункта и адреса: Geocoder; у `RentalPoint` сохраняются `lat` / `lng`
- расстояние: Router API
- стоимость: зона до 5 км бесплатно, дальше базовая ставка + цена за км в `shared/config/delivery.ts`

Цитата одна и та же, пишется в свой заказ: у брони и у `SaleOrder` поле `deliveryCost`. Набор фильтров каталога от этого не меняется.
