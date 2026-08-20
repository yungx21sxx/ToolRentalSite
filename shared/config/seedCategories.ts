export interface SeedSubCategory {
  name: string
  slug: string
}

export interface SeedCategory {
  name: string
  slug: string
  subCategories: SeedSubCategory[]
}

export const seedCategories: SeedCategory[] = [
  {
    name: 'Дорожно-строительная техника',
    slug: 'dorozhno_stroitelnaya_tekhnika',
    subCategories: [
      { name: 'Бензорезы', slug: 'benzorezy' },
      { name: 'Виброплиты', slug: 'vibroplity' },
      { name: 'Вибротрамбовки', slug: 'vibrotrambovki' },
      { name: 'Воздуходувки', slug: 'vozdukhoduvki' },
      { name: 'Резчики швов', slug: 'rezchiki_shvov' },
      { name: 'Осветительные мачты', slug: 'osvetitelnye_machty' }
    ]
  },
  {
    name: 'Измерительные инструменты',
    slug: 'izmeritelnye_instrumenty',
    subCategories: [
      { name: 'Детектор проводки', slug: 'detektor_provodki' },
      { name: 'Лазерный нивелир', slug: 'lazernyy_nivelir' },
      { name: 'Оптический нивелир', slug: 'opticheskiy_nivelir' },
      {
        name: 'Толщиномер лако-красочного покрытия',
        slug: 'tolshchinomer_lako_krasochnogo_pokrytiya'
      },
      { name: 'Мультиметр', slug: 'multimetr' },
      { name: 'Пирометр', slug: 'pirometr' },
      { name: 'Склерометр', slug: 'sklerometr' },
      { name: 'Дальномер', slug: 'dalnomer' },
      { name: 'Тепловизор', slug: 'teplovizor' }
    ]
  },
  {
    name: 'Компрессоры и насосы',
    slug: 'kompressory_i_nasosy',
    subCategories: [
      { name: 'Мотопомпы', slug: 'motopompy' },
      { name: 'Погружные насосы', slug: 'pogruzhnye_nasosy' },
      { name: 'Электрические компрессоры', slug: 'elektricheskie_kompressory' }
    ]
  },
  {
    name: 'Леса и опалубка',
    slug: 'lesa_i_opalubka',
    subCategories: [
      { name: 'Лестницы и стремянки', slug: 'lestnitsy_i_stremyanki' },
      { name: 'Вышки тура', slug: 'vyshki_tura' }
    ]
  },
  {
    name: 'Мойка и уборка',
    slug: 'moyka_i_uborka',
    subCategories: [
      { name: 'Минимойка', slug: 'minimoyka' },
      { name: 'Пароочистители', slug: 'paroochistiteli' },
      { name: 'Промышленный пылесос', slug: 'promyshlennyy_pylesos' },
      { name: 'Поломоечная машина', slug: 'polomoechnaya_mashina' }
    ]
  },
  {
    name: 'Оборудование для бетона',
    slug: 'oborudovanie_dlya_betona',
    subCategories: [
      { name: 'Бетономешалка', slug: 'betonomeshalka' },
      { name: 'Глубинный вибратор', slug: 'glubinnyy_vibrator' },
      { name: 'Миксер', slug: 'mikser' },
      { name: 'Виброрейка', slug: 'vibroreyka' },
      {
        name: 'Инструмент для гибки арматуры (Армогибы)',
        slug: 'instrument_dlya_gibki_armatury_armogiby'
      }
    ]
  },
  {
    name: 'Подъёмное оборудование',
    slug: 'podyemnoe_oborudovanie',
    subCategories: [
      { name: 'Тележки гидравлические', slug: 'telezhki_gidravlicheskie' },
      { name: 'Домкраты', slug: 'domkraty' }
    ]
  },
  {
    name: 'Прочее',
    slug: 'prochee',
    subCategories: [
      { name: 'Для буров', slug: 'dlya_burov' },
      { name: 'Зарядные устройства', slug: 'zaryadnye_ustroystva' },
      { name: 'Канистры', slug: 'kanistry' },
      { name: 'Монтажный пистолет', slug: 'montazhnyy_pistolet' },
      { name: 'Ручной инструмент', slug: 'ruchnoy_instrument' },
      { name: 'Стеклодомкраты', slug: 'steklodomkraty' },
      { name: 'Трубогибы', slug: 'trubogiby' },
      { name: 'Удлинители', slug: 'udliniteli' }
    ]
  },
  {
    name: 'Садовая техника',
    slug: 'sadovaya_tekhnika',
    subCategories: [
      { name: 'Аэратор', slug: 'aerator' },
      { name: 'Бензобуры', slug: 'benzobury' },
      { name: 'Бензопилы', slug: 'benzopily' },
      { name: 'Газонокосилки', slug: 'gazonokosilki' },
      { name: 'Измельчитель веток', slug: 'izmelchitel_vetok' },
      { name: 'Каток садовый', slug: 'katok_sadovyy' },
      { name: 'Культиваторы и мотоблоки', slug: 'kultivatory_i_motobloki' },
      { name: 'Кусторезы', slug: 'kustorezy' },
      { name: 'Садовая тележка', slug: 'sadovaya_telezhka' },
      { name: 'Триммеры', slug: 'trimmery' }
    ]
  },
  {
    name: 'По назначению',
    slug: 'po_naznacheniyu',
    subCategories: [
      { name: 'Временные сооружения', slug: 'vremennye_sooruzheniya' },
      { name: 'Демонтаж, сверление', slug: 'demontazh_sverlenie' },
      { name: 'Для дома и дачи', slug: 'dlya_doma_i_dachi' },
      { name: 'Для земельных работ', slug: 'dlya_zemelnykh_rabot' },
      { name: 'Измерения', slug: 'izmereniya' },
      { name: 'Мойка и уборка', slug: 'naznachenie_moyka_i_uborka' },
      { name: 'Обогрев и сушка', slug: 'obogrev_i_sushka' },
      { name: 'Обработка полов', slug: 'obrabotka_polov' },
      { name: 'Пиление и резка', slug: 'pilenie_i_rezka' },
      { name: 'Силовая техника', slug: 'silovaya_tekhnika' }
    ]
  },
  {
    name: 'Сварка и пайка',
    slug: 'svarka_i_payka',
    subCategories: [
      {
        name: 'Паяльник для полипропиленовых труб',
        slug: 'payalnik_dlya_polipropilenovykh_trub'
      },
      { name: 'Сварочный аппарат', slug: 'svarochnyy_apparat' }
    ]
  },
  {
    name: 'Специализированное оборудование',
    slug: 'spetsializirovannoe_oborudovanie',
    subCategories: [
      { name: 'Резьбонарезной инструмент', slug: 'rezbonareznoy_instrument' },
      { name: 'Сантехническое оборудование', slug: 'santekhnicheskoe_oborudovanie' },
      { name: 'Установка алмазного бурения', slug: 'ustanovka_almaznogo_bureniya' },
      { name: 'Электромонтажный инструмент', slug: 'elektromontazhnyy_instrument' },
      { name: 'Кровельное оборудование', slug: 'krovelnoe_oborudovanie' },
      { name: 'Растворные станции', slug: 'rastvornye_stantsii' },
      { name: 'Окрасочный аппарат', slug: 'okrasochnyy_apparat' }
    ]
  },
  {
    name: 'Станки',
    slug: 'stanki',
    subCategories: [
      { name: 'Плиткорезы', slug: 'plitkorezy' },
      { name: 'Рейсмусовый станок', slug: 'reysmusovyy_stanok' },
      { name: 'Фрезер', slug: 'frezer' },
      { name: 'Дрель на магнитной подошве', slug: 'drel_na_magnitnoy_podoshve' },
      { name: 'Камнерезные станки', slug: 'kamnereznye_stanki' },
      { name: 'Отрезной станок', slug: 'otreznoy_stanok' }
    ]
  },
  {
    name: 'Тепловые пушки',
    slug: 'teplovye_pushki',
    subCategories: [
      { name: 'Газовые тепловые пушки', slug: 'gazovye_teplovye_pushki' },
      { name: 'Электрические тепловые пушки', slug: 'elektricheskie_teplovye_pushki' },
      { name: 'Промышленные вентиляторы', slug: 'promyshlennye_ventilyatory' },
      { name: 'Дизельные тепловые пушки', slug: 'dizelnye_teplovye_pushki' },
      { name: 'Осушители воздуха', slug: 'osushiteli_vozdukha' },
      { name: 'Теплогенераторы', slug: 'teplogeneratory' }
    ]
  },
  {
    name: 'Шлифовальное оборудование',
    slug: 'shlifovalnoe_oborudovanie',
    subCategories: [
      { name: 'Ленточно-шлифовальные машины', slug: 'lentochno_shlifovalnye_mashiny' },
      { name: 'Мозаично-шлифовальные машины', slug: 'mozaichno_shlifovalnye_mashiny' },
      { name: 'Паркето-шлифовальные машины', slug: 'parketo_shlifovalnye_mashiny' },
      { name: 'Строгальные машины', slug: 'strogalnye_mashiny' },
      { name: 'Шлифовальные машины для стен', slug: 'shlifovalnye_mashiny_dlya_sten' },
      {
        name: 'Эксцентриковые шлифовальные машины',
        slug: 'ekstsentrikovye_shlifovalnye_mashiny'
      },
      { name: 'Фрезеровальные машины по бетону', slug: 'frezerovalnye_mashiny_po_betonu' },
      { name: 'Затирочные машины по бетону', slug: 'zatirochnye_mashiny_po_betonu' }
    ]
  },
  {
    name: 'Электроинструменты',
    slug: 'elektroinstrumenty_',
    subCategories: [
      { name: 'Гайковерты', slug: 'gaykoverty' },
      { name: 'Граверы', slug: 'gravery' },
      { name: 'Дрели электрические', slug: 'dreli_elektricheskie' },
      { name: 'Заклепочники', slug: 'zaklepochniki' },
      { name: 'Краскопульты', slug: 'kraskopulty_' },
      { name: 'Отбойные молотки', slug: 'otboynye_molotki' },
      { name: 'Перфораторы', slug: 'perforatory' },
      { name: 'Сабельные Пилы', slug: 'sabelnye_pily' },
      { name: 'Строительные фены', slug: 'stroitelnye_feny' },
      { name: 'Торцовочные пилы', slug: 'tortsovochnye_pily' }
    ]
  },
  {
    name: 'Электростанции',
    slug: 'elektrostantsii_',
    subCategories: [
      { name: 'Бензиновые электростанции', slug: 'benzinovye_elektrostantsii' },
      { name: 'Дизельные электростанции', slug: 'dizelnye_elektrostantsii' }
    ]
  },
  {
    name: 'Турестический инвентарь',
    slug: 'tourism',
    subCategories: [
      { name: 'Палатки', slug: 'palatki' }
    ]
  }
]
