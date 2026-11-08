---
name: Shop sale architecture
overview: Продажа выносится в отдельные клиентские модули по тому же разрезу, что аренда. Модули не импортируют друг друга. Общий код обоих каналов живёт в app/common, страницы только собирают свой модуль.
todos:
  - id: schema-channel
    content: Добавить на Product флаги каналов, salePrice, saleStock, slug; модели SaleOrder и SaleOrderItem; фильтр forRent в текущих арендных выборках
    status: completed
  - id: shop-public
    content: "Модули shop-home, shop-catalog и shop-product: главная продаж по каркасу арендной главной, SSR-каталог, карточка по slug, отдельные SEO и sitemap"
    status: completed
  - id: shop-checkout
    content: Модуль shop-cart, сторы в app/common/stores, checkout без дат и залога, модуль lk с вкладкой покупок, CRM sale-orders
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

На Nuxt Layers приложение на этом этапе не переводится. Платежи и прочие интеграции третьего этапа садятся новыми модулями в `app/modules` и `server/modules` и общим кодом в `app/common`. Layers имеют смысл позже, если CRM или публичный сайт станут двумя отдельно собираемыми приложениями с общим слоем.

Аренда остаётся на текущих URL (`/catalog/**`, `/product/:uuid`, `/cart`, `/checkout`, `/favorites`). Продажа не расширяет эти страницы режимом и не переиспользует их Pinia-сторы. Переключатель «Аренда / Магазин» в шапке — это переход между двумя деревьями ссылок, а не вкладка на одном роуте.

```mermaid
flowchart LR
  product[Product]
  product --> rentPages["/catalog и /product/uuid"]
  product --> salePages["/shop/**"]
  rentPages --> rentCart[cart cookie]
  salePages --> saleCart[shop-cart cookie]
  rentCart --> booking[Booking]
  saleCart --> saleOrder[SaleOrder]
```

## Граница данных

В [prisma/schema.prisma](prisma/schema.prisma) товар остаётся одной записью. `purchasePrice` — себестоимость, её не используем как цену витрины. `ProductRentalPoint.stockQuantity` остаётся складским остатком аренды.

Новые поля товара:

- `forRent` (по умолчанию `true`) и `forSale` (по умолчанию `false`)
- `salePrice`, `saleStock` — цена и остаток продажи, отдельные от аренды
- `slug` `@unique` — обязателен, если `forSale`

Публичные выборки жёстко фильтруются: каталог и карточка аренды только `forRent`, магазин только `forSale`. Товар с обоими флагами существует на двух URL с разным title, H1, ценой и schema.org `Offer`. Canonical каждой страницы указывает на саму себя. Связь «Купить» / «В аренду» — обычная ссылка на другой URL, без общих кнопок и без общей корзины.

Заказ покупки — отдельные `SaleOrder` и `SaleOrderItem`, не `Booking`. У покупки нет дат, залога и статусов просрочки. Статусы: `SiteRequest`, `Confirmed`, `Completed`, `Cancelled`. Оформление списывает только `saleStock`.

Категории общие (`Category` / `SubCategory`). В сайтмапе и в сайдбаре категория попадает в аренду, только если в ней есть `forRent`, и в магазин — только если есть `forSale`.

## Публичные URL магазина

- `/shop` — отдельная SEO-главная продаж, те же секции, что у арендной главной
- `/shop/catalog`, `/shop/catalog/:categorySlug`, `/shop/catalog/:categorySlug/:subcategorySlug`
- `/shop/product/:slug`
- `/shop/cart`, `/shop/favorites`, `/shop/checkout` — `noindex`, в `robots` disallow

Префикс `/shop/catalog` и `/shop/product` отделяет категории от служебных страниц, чтобы slug категории не столкнулся с `cart`.

## Клиентские модули

Публичный сайт уже разрезан по фичам, а не по «режиму». Страница — оболочка, логика живёт в модуле:

- [app/pages/catalog/index.vue](app/pages/catalog/index.vue) только монтирует `CatalogPage` из [app/modules/catalog](app/modules/catalog)
- [app/pages/product/[uuid].vue](app/pages/product/[uuid].vue) собирает компоненты и composable модуля `product`
- [app/pages/cart.vue](app/pages/cart.vue) гидрирует корзину и рисует компоненты [app/modules/cart](app/modules/cart); cookie-стор лежит в [app/common/stores](app/common/stores), потому что его читает шапка
- админка: страница задаёт `layout` и монтирует один компонент, фича лежит в `app/modules/admin/<feature>`

Магазин повторяет этот разрез отдельными модулями. Общего модуля с веткой `rent | sale` нет.

Направление зависимостей одностороннее. Фичевый модуль импортирует только `app/common` и `shared`. Модуль не импортирует другой модуль. `app/common` не импортирует модули. Страница — корень сборки и импортирует один свой модуль.

```mermaid
flowchart TB
  pages[app/pages]
  catalog[modules/catalog]
  product[modules/product]
  cart[modules/cart]
  shopHome[modules/shop-home]
  shopCatalog[modules/shop-catalog]
  shopProduct[modules/shop-product]
  shopCart[modules/shop-cart]
  common[app/common]
  pages --> catalog
  pages --> product
  pages --> cart
  pages --> shopHome
  pages --> shopCatalog
  pages --> shopProduct
  pages --> shopCart
  catalog --> common
  product --> common
  cart --> common
  shopHome --> common
  shopCatalog --> common
  shopProduct --> common
  shopCart --> common
```

Сейчас это правило уже нарушено, и новый код те же рёбра не копирует. В `app/common` переезжает всё, что нужно двум модулям или оболочке:

- `buildCatalogPath` из [catalog-dto.ts](app/modules/catalog/utils/catalog-dto.ts). Его импортируют [FooterSection.vue](app/common/ui/FooterSection.vue), [SearchProductsModal.vue](app/common/ui/menu/components/SearchProductsModal.vue) и [ProductSimilarCarouselSlider.vue](app/modules/product/components/ProductSimilarCarouselSlider.vue)
- `buildProductRouteQueryFromBookingQuery` из [product-query.ts](app/modules/product/utils/product-query.ts). Его импортируют карточки [app/modules/cart](app/modules/cart) и [app/pages/favorites.vue](app/pages/favorites.vue)
- галерея и HTML-описание из модуля `product`
- подсказка адреса и composable цитаты доставки

После переноса каталог, товар, корзина и магазин берут эти символы из `app/common/commerce` и `app/common/ui`. Фильтровый DTO каталога остаётся в модуле каталога: он нужен только ему.

Внутри каждого shop-модуля те же папки, что у близнеца: `components`, `composables`, `stores`, `utils`, `types`.

- `app/modules/shop-home` — главная продаж `/shop`. Страница [app/pages/shop/index.vue](app/pages/shop/index.vue) только монтирует виджеты этого модуля и `ContactsSection` из `app/common`. Виджеты [app/modules/main-page](app/modules/main-page) она не импортирует.
- `app/modules/shop-catalog` — близнец `catalog`: `ShopCatalogPage`, header без дат и пункта проката, список, сайдбар категорий, `useShopCatalogStore`, `useShopCatalogRouteSync`, `useShopCatalogSeo`, `shop-catalog-dto`. Страницы `app/pages/shop/catalog/**` только импортируют `ShopCatalogPage`. Список грузится через `useAsyncData` на сервере: арендный каталог дорисовывает сетку в `onMounted` в [useCatalogRouteSync.ts](app/modules/catalog/composables/useCatalogRouteSync.ts), магазин так не делает. Query магазина — категория и сортировка, без `startDate`, `endDate`, `orderType`, `rentalPointId`.
- `app/modules/shop-product` — близнец `product`: `useShopProductPage`, `useShopProductSeo`, стор карточки, обзор с ценой продажи, форма «Купить» (количество, остаток, в корзину / в избранное), похожие товары. [app/pages/shop/product/[slug].vue](app/pages/shop/product/[slug].vue) собирает эти компоненты так же, как арендная карточка. Стора бронирования и `ProductBookingForm` здесь нет.
- `app/modules/shop-cart` — близнец `cart`: карточки позиций, пустое состояние, сводка, форма покупателя. Страницы `app/pages/shop/cart.vue`, `favorites.vue`, `checkout.vue` сами ходят в API, как [app/pages/cart.vue](app/pages/cart.vue). Дат и залога в типах формы нет.

Сторы, которые читает шапка, остаются в `app/common/stores`, рядом с `cart.ts` и `favorites.ts`:

- `shop-cart.ts` — `{ slug, amount }[]`, ключ cookie `shop-cart`
- `shop-favorites.ts` — список slug, ключ `shop-favorites`
- `commerce-mode.ts` — `'rent' | 'sale'`, ключ cookie `commerce-mode`, тот же persist, что у пункта проката в [rental-point.ts](app/common/stores/rental-point.ts)

Режим страницы задаёт маршрут, стор его только запоминает. Вход на `/shop` и `/shop/**` записывает `sale`. Вход на `/catalog/**`, `/product/**`, `/cart`, `/checkout`, `/favorites`, `/categories` записывает `rent`. Главная, контакты, личный кабинет и юридические страницы cookie не меняют: шапка читает последнее значение и ведёт каталог, поиск и корзину в этот канал. Каталог и карточка стор не читают и не рисуют другой канал на том же URL.

Фичевые сторы каталога и карточки остаются внутри своих модулей: `useCatalogStore` не узнаёт о магазине, `useShopCatalogStore` не узнаёт об аренде.

Карточки обоих каналов лежат в `app/common/ui/product`, как уже лежит [ProductCard.vue](app/common/ui/product/ProductCard.vue). Рядом появляются `SaleProductCard`, `ProductPhotoGallery` и `ProductDescription`. `shop-catalog` и `shop-product` импортируют карточку продажи из common и не импортируют друг друга. `ProductCard` остаётся карточкой аренды: цены за сутки и ссылка на `/product/:uuid`.

Шапка и футер остаются в `app/common` и не импортируют фичевые модули. `app/common/commerce/useCommerceChannel.ts` берёт режим из `commerce-mode` и отдаёт ссылки каталога, корзины, избранного и поиска. [NavigationMenu.vue](app/common/ui/menu/components/NavigationMenu.vue) берёт бейдж активной корзины. Поиск магазина — вторая модалка в `app/common/ui/menu`, путь она собирает функцией из `app/common/commerce` и не открывает `/product/:uuid`. Футер показывает категории канала через те же сборщики путей.

Серверные обработчики остаются тонкими, логика — в `server/modules` с теми же именами: `shop-catalog`, `shop-product`, `shop-checkout`. Публичные ручки: `server/api/shop/catalog/**`, `server/api/shop/product/[slug].get.ts`, `server/api/shop/cart/**`.

SEO-composable магазина живут в `shop-home`, `shop-catalog` и `shop-product` и не правят [useCatalogSeo.ts](app/modules/catalog/composables/useCatalogSeo.ts) и [useProductSeo.ts](app/modules/product/composables/useProductSeo.ts):

- title и description со словом «купить», цена разовая
- `Offer.price` = `salePrice`, наличие из `saleStock`
- sitemap в [server/api/__sitemap__/urls.ts](server/api/__sitemap__/urls.ts): `/shop`, категории магазина и карточки `/shop/product/:slug`
- арендный sitemap сужается до товаров `forRent`, чтобы продажа-only не попала в `/catalog`

## Главная магазина

`/shop` — отдельная главная продаж. Она повторяет дизайн и порядок секций арендной главной [app/pages/index.vue](app/pages/index.vue) и остаётся своим URL. Арендная главная `/` не меняется. Виджеты `shop-home` не импортируют [app/modules/main-page](app/modules/main-page): совпадает каркас, тексты и ссылки только про покупку.

Секции сверху вниз:

- Hero по каркасу [HeroWidget.vue](app/modules/main-page/HeroWidget.vue). H1 про покупку инструмента в Краснодаре, чипы преимуществ продажи, кнопки «Найти инструмент» и «Контакты». Поиск открывает модалку магазина из `app/common`.
- Сетка категорий по каркасу [CategoriesWidget.vue](app/modules/main-page/CategoriesWidget.vue). Только категории с товарами `forSale`, ссылки ведут на `/shop/catalog/:categorySlug`. Блок грузится в `setup` через `useAsyncData`, чтобы ссылки были в HTML.
- Преимущества и отзывы по каркасу [AdvantagesWidget.vue](app/modules/main-page/AdvantagesWidget.vue). Тексты про покупку. Виджет отзывов Яндекса тот же: организация одна.
- Четыре шага покупки по сетке [RulesWidget.vue](app/modules/main-page/RulesWidget.vue): выбрал товар, оформил заказ, получил доставкой или самовывозом, забрал. Дат, залога и возврата в текстах нет.
- Контакты — готовый [ContactsSection.vue](app/common/ui/ContactsSection.vue).

`useShopHomeSeo` повторяет набор мета арендной главной: title, description, Open Graph, canonical `https://duck-prokat.ru/shop`, `WebPage` и крошки «Главная → Магазин». В title и description слово «купить», цена не посуточная. В sitemap у `/shop` приоритет рядом с `/`. Canonical страниц друг на друга не указывает. Переключатель в шапке в канале продаж открывает эту страницу.

## Корзина, оформление, ЛК, CRM

Оформление покупки вызывает `server/modules/shop-checkout` из страницы `app/pages/shop/checkout.vue`. Модуль повторяет [server/modules/checkout](server/modules/checkout): клиент, телефон, самовывоз или доставка, сумма = товары + доставка, без залога. Заявка создаёт `SaleOrder` и шлёт Telegram-уведомление отдельным типом. UI формы — компоненты `shop-cart`, не `CheckoutCustomerFormCard` из модуля аренды.

ЛК сейчас собран целиком в [app/pages/lk.vue](app/pages/lk.vue). Список аренд переезжает в `app/modules/lk`, страница остаётся вкладками. «Мои аренды» по-прежнему ходят в `GET /api/lk/orders`. «Мои покупки» — компонент того же модуля и `GET /api/lk/purchases`.

Админка остаётся набором фич в `app/modules/admin`. Эти фичи тоже не импортируют друг друга: `sale-order-crud` не берёт форму брони, общая навигация лежит в [app/common/admin/navigation.ts](app/common/admin/navigation.ts).

- поля продажи добавляются в существующий `admin/product-crud`, вторая форма товара не заводится
- заказы покупки повторяют пару `admin/bookings` + `admin/booking-crud`: модули `admin/sale-orders` и `admin/sale-order-crud`, страницы `app/pages/admin/sale-orders/**` только монтируют таблицу или форму
- брони и их статусы не меняются

## График сотрудников

Только CRM, без публичных страниц. Модели `Employee` (имя, телефон, активность, точки `RentalPoint`) и `Shift` (сотрудник, точка, начало, конец). Клиентская фича — `app/modules/admin/schedule`, страница [app/pages/admin/schedule.vue](app/pages/admin/schedule.vue) задаёт admin-layout и монтирует календарь модуля. Сервер — `server/modules/admin/schedule`. Роль `User` / `Admin` не расширяется: сотрудники графика не являются учётками сайта.

## Доставка

На клиенте доставка — часть `app/common`: `app/common/ui/delivery` и composable цитаты. `cart` и `shop-cart` импортируют её оттуда и ходят в `/api/delivery` через `app/common/api`. Отдельного клиентского модуля доставки нет. Ключ Яндекса только в `runtimeConfig`.

Серверный расчёт — `server/modules/delivery`. Его вызывают обработчики `/api/delivery` и оформление обоих заказов. Клиентские модули этот серверный модуль не импортируют.

- подсказки адреса: Geosuggest
- координаты пункта и адреса: Geocoder; у `RentalPoint` сохраняются `lat` / `lng`
- расстояние: Router API
- стоимость: зона до 5 км бесплатно (как на главной), дальше базовая ставка + цена за км в `shared/config/delivery.ts`

В корзине и на оформлении аренды и покупки показывается одна и та же цитата, но пишется она в состояние своего заказа: у брони и у `SaleOrder` поле `deliveryCost`. Арендный каталог и карточка от этого не меняют набор фильтров.
