import type { Event } from './events'
// Isolated design fixtures. Production routes never import this module.
export const previewEvents: Event[] = [
  {
    id: 'demo-1',
    slug: 'frontend-future',
    title: {
      ru: 'Frontend. За пределами фреймворков',
      en: 'Frontend. Beyond frameworks',
    },
    description: {
      ru: 'Один день, чтобы пересобрать взгляд на веб. Архитектура, производительность и интерфейсы, которые делают сложное простым. Без рекламных докладов — с кодом, вопросами и людьми, которым не всё равно.',
      en: 'One day to rethink the web. Architecture, performance and interfaces that make complexity feel simple. Real code, thoughtful questions and people who care.',
    },
    city: 'Москва',
    cityEn: 'Moscow',
    topic: 'development',
    format: 'conference',
    startsAt: '2026-12-12T07:00:00Z',
    timezone: 'Europe/Moscow',
    registrationOpensAt: '2026-11-01T07:00:00Z',
    capacity: 800,
    available: 126,
    price: 450000,
    venue: { ru: 'Пространство «Хлебозавод»', en: 'Khlebozavod space' },
    address: {
      ru: 'Новодмитровская улица, 1',
      en: '1 Novodmitrovskaya Street',
    },
    cover: 'orbit',
    speakers: [
      {
        name: 'Алексей Смирнов',
        role: { ru: 'Frontend Lead · Яндекс', en: 'Frontend Lead · Yandex' },
        initials: 'АС',
        photoUrl: '/media/speakers/alexey.webp',
      },
      {
        name: 'Мария Волкова',
        role: { ru: 'Staff Engineer · Т-Банк', en: 'Staff Engineer · T-Bank' },
        initials: 'МВ',
        photoUrl: '/media/speakers/maria.webp',
      },
    ],
    program: [
      {
        time: '10:00',
        title: {
          ru: 'Знакомство и утренний кофе',
          en: 'Welcome and morning coffee',
        },
      },
      {
        time: '11:00',
        title: {
          ru: 'Архитектура, которая выдержит завтра',
          en: 'Architecture built for tomorrow',
        },
      },
      {
        time: '13:00',
        title: {
          ru: 'Обед и разговоры без слайдов',
          en: 'Lunch and conversations without slides',
        },
      },
      {
        time: '14:00',
        title: {
          ru: 'Веб после очередного фреймворка',
          en: 'The web after the next framework',
        },
      },
    ],
  },
  {
    id: 'demo-2',
    slug: 'design-systems',
    title: {
      ru: 'Дизайн-системы, которые живут',
      en: 'Design systems that live',
    },
    description: {
      ru: 'От библиотеки компонентов к общему языку команды. Разберём токены, процессы и реальный опыт внедрения.',
      en: 'From component libraries to a shared team language. Tokens, processes and real implementation experience.',
    },
    city: 'Санкт-Петербург',
    cityEn: 'Saint Petersburg',
    topic: 'design',
    format: 'workshop',
    startsAt: '2026-12-10T15:00:00Z',
    timezone: 'Europe/Moscow',
    registrationOpensAt: '2026-11-01T07:00:00Z',
    capacity: 40,
    available: 8,
    price: 250000,
    venue: { ru: 'Севкабель Порт', en: 'Sevkabel Port' },
    address: { ru: 'Кожевенная линия, 40', en: '40 Kozhevennaya Line' },
    cover: 'type',
    speakers: [
      {
        name: 'Анна Белова',
        role: { ru: 'Design Lead · Авито', en: 'Design Lead · Avito' },
        initials: 'АБ',
        photoUrl: '/media/speakers/anna.webp',
      },
    ],
    program: [
      {
        time: '18:00',
        title: {
          ru: 'Токены и общий язык',
          en: 'Tokens and a common language',
        },
      },
      {
        time: '19:00',
        title: {
          ru: 'Практика на живом продукте',
          en: 'Hands-on product workshop',
        },
      },
    ],
  },
  {
    id: 'demo-3',
    slug: 'product-people',
    title: {
      ru: 'Продукт начинается с людей',
      en: 'Products begin with people',
    },
    description: {
      ru: 'Исследования, продуктовые решения и честный разговор о том, что действительно нужно пользователям.',
      en: 'Research, product decisions and an honest conversation about what people really need.',
    },
    city: 'Казань',
    cityEn: 'Kazan',
    topic: 'product',
    format: 'meetup',
    startsAt: '2026-12-11T15:30:00Z',
    timezone: 'Europe/Moscow',
    registrationOpensAt: '2026-11-01T07:00:00Z',
    capacity: 120,
    available: 37,
    price: 0,
    venue: { ru: 'ИТ-парк', en: 'IT Park' },
    address: { ru: 'Петербургская улица, 52', en: '52 Peterburgskaya Street' },
    cover: 'blocks',
    speakers: [
      {
        name: 'Дмитрий Орлов',
        role: { ru: 'Head of Product', en: 'Head of Product' },
        initials: 'ДО',
        photoUrl: '/media/speakers/dmitry.webp',
      },
    ],
    program: [
      {
        time: '18:30',
        title: { ru: 'Что скрывается за метриками', en: 'Beyond the metrics' },
      },
      {
        time: '19:30',
        title: { ru: 'Открытая дискуссия', en: 'Open discussion' },
      },
    ],
  },
  {
    id: 'demo-4',
    slug: 'ai-in-production',
    title: {
      ru: 'AI в продакшене. Без магии',
      en: 'AI in production. No magic',
    },
    description: {
      ru: 'Как запускать полезные AI-функции, оценивать качество и контролировать стоимость.',
      en: 'Ship useful AI features, evaluate quality and keep costs under control.',
    },
    city: 'Новосибирск',
    cityEn: 'Novosibirsk',
    topic: 'data',
    format: 'conference',
    startsAt: '2026-12-15T03:00:00Z',
    timezone: 'Asia/Novosibirsk',
    registrationOpensAt: '2026-11-01T07:00:00Z',
    capacity: 300,
    available: 64,
    price: 390000,
    venue: { ru: 'Академпарк', en: 'Academpark' },
    address: { ru: 'Николаева, 12', en: '12 Nikolaeva Street' },
    cover: 'nodes',
    speakers: [
      {
        name: 'Елена Ким',
        role: { ru: 'ML Engineer', en: 'ML Engineer' },
        initials: 'ЕК',
        photoUrl: '/media/speakers/elena.webp',
      },
    ],
    program: [
      {
        time: '10:00',
        title: {
          ru: 'От эксперимента к продукту',
          en: 'From experiment to product',
        },
      },
    ],
  },
  {
    id: 'demo-5',
    slug: 'interfaces-east',
    title: {
      ru: 'Интерфейсы на другом краю',
      en: 'Interfaces on the other side',
    },
    description: {
      ru: 'Встреча дизайнеров и разработчиков у океана. Доступность, типографика и детали.',
      en: 'Designers and developers meet by the ocean. Accessibility, typography and details.',
    },
    city: 'Владивосток',
    cityEn: 'Vladivostok',
    topic: 'design',
    format: 'meetup',
    startsAt: '2026-12-18T08:00:00Z',
    timezone: 'Asia/Vladivostok',
    registrationOpensAt: '2026-11-01T07:00:00Z',
    capacity: 80,
    available: 0,
    price: 0,
    venue: { ru: 'Центр «Заря»', en: 'Zarya Centre' },
    address: {
      ru: 'Проспект 100-летия Владивостока, 155',
      en: '155 100-letiya Avenue',
    },
    cover: 'wave',
    speakers: [
      {
        name: 'Полина Ли',
        role: { ru: 'Product Designer', en: 'Product Designer' },
        initials: 'ПЛ',
        photoUrl: '/media/speakers/polina.webp',
      },
    ],
    program: [
      {
        time: '18:00',
        title: { ru: 'Дизайн на расстоянии', en: 'Design across distances' },
      },
    ],
  },
  {
    id: 'demo-6',
    slug: 'backend-practice',
    title: {
      ru: 'Backend: держим нагрузку',
      en: 'Backend: built for the load',
    },
    description: {
      ru: 'Конкурентные запросы, очереди и надёжность. Разбираем архитектуру на практике.',
      en: 'Concurrency, queues and reliability. Architecture through hands-on practice.',
    },
    city: 'Москва',
    cityEn: 'Moscow',
    topic: 'development',
    format: 'workshop',
    startsAt: '2026-12-19T08:00:00Z',
    timezone: 'Europe/Moscow',
    registrationOpensAt: '2026-11-01T07:00:00Z',
    capacity: 32,
    available: 12,
    price: 320000,
    venue: { ru: 'Старт Хаб', en: 'Start Hub' },
    address: {
      ru: 'Большая Новодмитровская, 36',
      en: '36 Bolshaya Novodmitrovskaya',
    },
    cover: 'grid',
    speakers: [
      {
        name: 'Игорь Павлов',
        role: { ru: 'Backend Architect', en: 'Backend Architect' },
        initials: 'ИП',
        photoUrl: '/media/speakers/igor.webp',
      },
    ],
    program: [
      {
        time: '11:00',
        title: {
          ru: 'Гонки за последнее место',
          en: 'Racing for the last seat',
        },
      },
    ],
  },
]
