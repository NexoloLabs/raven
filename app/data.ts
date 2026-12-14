export type Flags = "verified" | "illustrative";
export type IconName =
  | "site" | "estimate" | "user" | "platform" | "mini" | "operation"
  | "tools" | "link" | "bolt" | "code" | "layers" | "arrow" | "chevron"
  | "close" | "menu" | "chat" | "pencil" | "check" | "copy" | "mail" | "plane" | "phone" | "quote";
export type AnchorId = "top" | "services" | "work" | "reviews" | "process" | "estimate" | "faq" | "contact";
export type Messenger = {
  id: "telegram" | "max" | "whatsapp";
  label: string;
  operationalDestination: string | null;
  authorized: boolean;
};
export const org = {
  name: "Raven Agency",
  namePrimary: "Raven",
  nameAccent: "Agency",
  type: "Диджитал-агентство",
  title: "Сайты и цифровые системы для бизнеса",
  support: "Для продаж, работы с клиентами и автоматизации внутри компании.",
  primaryLabel: "Обсудить проект",
  examplesLabel: "Посмотреть примеры",
  publicContact: null as { label: string; href: string } | null,
  messengers: [
    { id: "telegram", label: "Telegram", operationalDestination: null, authorized: false },
    { id: "max", label: "MAX", operationalDestination: null, authorized: false },
    { id: "whatsapp", label: "WhatsApp", operationalDestination: null, authorized: false },
  ] satisfies Messenger[],
};
export const navigation = [
  ["services", "Услуги"], ["work", "Работы"], ["reviews", "Отзывы"],
  ["process", "Процесс"], ["contact", "Контакты"],
] as const satisfies readonly (readonly [AnchorId, string])[];
export const demoNote = {
  work: "Сценарии приведены для демонстрации. Это не выполненные клиентские проекты.",
  reviews: "Тексты приведены для демонстрации и не являются отзывами клиентов Raven Agency.",
  services: "Карточки с пометкой «Демо» показывают формат каталога, а не подтверждённые услуги.",
};
export type Service = { id: string; name: string };
export type Category = {
  id: string; label: string; detail: string; icon: IconName; status: Flags; items: readonly Service[];
};
const record = (id: string, label: string, detail: string, icon: IconName, items: readonly [string, string][], status: Flags = "verified"): Category =>
  ({ id, label, detail, icon, status, items: items.map(([id,n]) => ({id, name:n})) });
export const serviceCategories: readonly Category[] = [
  record("sales", "Сайты и заявки", "Витрина, заказ и обработка обращений", "site", [
    ["u01", "Лендинги и корпоративные сайты"], ["u02", "Сайты-каталоги"], ["u03", "Интернет-магазины"],
    ["u31", "Автоматизация обработки заявок"],
  ]),
  record("calculations", "Расчёты и документы", "Выбор параметров и подготовка предложения", "estimate", [
    ["u05", "Онлайн-калькуляторы стоимости"], ["u06", "Конфигураторы товаров и услуг"],
    ["u23", "Генераторы коммерческих предложений"], ["u24", "Генераторы смет и документов"],
  ]),
  record("customer", "Клиентский сервис", "Кабинеты, запись и повторные обращения", "user", [
    ["u07", "Личные кабинеты клиентов"], ["u11", "Системы онлайн-бронирования"],
    ["u12", "Системы онлайн-записи"], ["u27", "Системы лояльности и бонусные программы"],
  ]),
  record("platforms", "Платформы с доступом", "Доступ, подписки и оптовые заказы", "platform", [
    ["u08", "Платформы для закрытых клубов"], ["u09", "Платформы для онлайн-школ"],
    ["u10", "Системы управления подписками"], ["u28", "B2B-порталы для оптовых клиентов"],
  ]),
  record("channels", "Telegram, ИИ и PWA", "Приложения, боты и умные помощники", "mini", [
    ["u13", "Веб-приложения (PWA)"], ["u14", "Telegram-боты"], ["u15", "Telegram Mini Apps"], ["u16", "ИИ-ассистенты и консультанты"],
  ]),
  record("operations", "Операционный учёт", "Заказы, запасы, персонал и производство", "operation", [
    ["u18", "Системы учёта заказов"], ["u19", "Системы складского учёта"],
    ["u20", "Системы управления персоналом"], ["u21", "Системы управления производством"],
  ]),
  record("internal", "Внутренние инструменты", "CRM, процессы и знания команды", "tools", [
    ["u04", "CRM-системы"], ["u17", "Системы автоматизации бизнес-процессов"],
    ["u25", "Электронные базы знаний"], ["u26", "Внутренние корпоративные порталы"],
  ]),
  record("data", "Интеграции и данные", "Связь сервисов, рассылки и отчёты", "link", [
    ["u22", "Системы аналитики и дашборды"], ["u29", "Системы автоматизации рассылок"],
    ["u30", "Интеграции между сервисами"], ["u32", "Автоматизация отчётности"],
  ]),
];
export const serviceFixtures: readonly Category[] = [
  record("demo-sale", "Витрина под заказ", "Пример товарной задачи", "site", [["demo-s1", "Пример: витрина с заявкой"]], "illustrative"),
  record("demo-doc", "Уточнение параметров", "Пример сбора вводных", "estimate", [["demo-s2", "Пример: шаблон расчёта"]], "illustrative"),
  record("demo-user", "Самообслуживание", "Пример клиентского доступа", "user", [["demo-s3", "Пример: просмотр статуса"]], "illustrative"),
  record("demo-data", "Единая сводка", "Пример организации данных", "link", [["demo-s4", "Пример: сводка из двух систем"]], "illustrative"),
];
export const serviceList = serviceCategories.flatMap((group) => group.items);
export type Work = {
  id: string; title: string; short: string; summary: string; status: Flags;
  art: "preview-modern" | "preview-product" | "preview-landing";
};
export const workRecords: readonly Work[] = [];
export const workFixtures: readonly Work[] = [
  { id: "work-order-demo", title: "Нестандартный заказ", short: "Параметры заказа", summary: "Покупатель задаёт параметры и оставляет запрос по нестандартной комплектации.", status: "illustrative", art: "preview-modern" },
  { id: "work-b2b-demo", title: "Повторный оптовый заказ", short: "Оптовый кабинет", summary: "Покупатель находит ранее заказанные позиции и собирает новый запрос.", status: "illustrative", art: "preview-product" },
  { id: "work-stock-demo", title: "Сводка заказов и остатков", short: "Заказы и остатки", summary: "Сотрудник сверяет статусы заказов и остатки в одной сводке.", status: "illustrative", art: "preview-landing" },
];
export type Review = { id: string; quote: string; status: Flags; attribution?: string };
export const reviewRecords: readonly Review[] = [];
export const reviewFixtures: readonly Review[] = [
  { id: "review-scope-demo", quote: "На обсуждении стало понятно, какие задачи войдут в первую версию сайта.", status: "illustrative" },
  { id: "review-workflow-demo", quote: "Список ролей помог команде увидеть, как сотрудники будут работать в кабинете.", status: "illustrative" },
  { id: "review-handoff-demo", quote: "Перед запуском было удобно сверить согласованные сценарии и список изменений.", status: "illustrative" },
];
export const stages: readonly { label: string; detail: string; icon: IconName }[] = [
  { label: "Обсуждение", detail: "Уточняем задачу и нужный результат.", icon: "chat" },
  { label: "Концепция", detail: "Определяем состав первой версии.", icon: "pencil" },
  { label: "Разработка", detail: "Сверяем работу согласованных сценариев.", icon: "code" },
  { label: "Запуск", detail: "Согласуем передачу и следующие шаги.", icon: "check" },
];
export const estimateFactors = [
  ["Сценарии и роли", "Какие действия выполняют покупатель, менеджер или администратор."],
  ["Данные и интеграции", "Где хранятся данные и какие сервисы должны обмениваться ими."],
  ["Границы первого запуска", "Что должно работать в первой версии и что можно сделать позже."],
] as const;
export type FaqRecord = { id: string; question: string; answer: string };
export const faq: readonly FaqRecord[] = [
  { id: "brief", question: "Нужно ли готовое техническое задание?", answer: "Нет. Для первого разговора достаточно описать, как задача решается сейчас и что должно измениться." },
  { id: "connections", question: "Можно ли связать действующие сервисы?", answer: "Интеграции входят в список услуг. Возможность подключения зависит от интерфейсов, прав доступа и ограничений конкретных сервисов." },
  { id: "existing", question: "Что нужно обсудить для доработки продукта?", answer: "Укажите, что уже работает, что важно сохранить и что требуется изменить. Возможность доработки можно обсудить после уточнения платформы и доступов. Пароли в заявку добавлять не нужно." },
  { id: "draft", question: "Что происходит с черновиком обращения?", answer: "Он собирается в панели, там же редактируется и копируется. На этом сайте обращение никому не отправляется." },
];
