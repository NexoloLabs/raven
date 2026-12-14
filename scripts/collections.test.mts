import assert from "node:assert/strict";
import { test } from "node:test";
import { availableCollection, cyclicWindow, pageWindow, ringIndex, validPage } from "../app/collections.ts";
import { org, reviewFixtures, serviceCategories, serviceList, workFixtures } from "../app/data.ts";

const expected = [
  "Лендинги и корпоративные сайты", "Сайты-каталоги", "Интернет-магазины", "CRM-системы",
  "Онлайн-калькуляторы стоимости", "Конфигураторы товаров и услуг", "Личные кабинеты клиентов", "Платформы для закрытых клубов",
  "Платформы для онлайн-школ", "Системы управления подписками", "Системы онлайн-бронирования", "Системы онлайн-записи",
  "Веб-приложения (PWA)", "Telegram-боты", "Telegram Mini Apps", "ИИ-ассистенты и консультанты",
  "Системы автоматизации бизнес-процессов", "Системы учёта заказов", "Системы складского учёта", "Системы управления персоналом",
  "Системы управления производством", "Системы аналитики и дашборды", "Генераторы коммерческих предложений", "Генераторы смет и документов",
  "Электронные базы знаний", "Внутренние корпоративные порталы", "Системы лояльности и бонусные программы", "B2B-порталы для оптовых клиентов",
  "Системы автоматизации рассылок", "Интеграции между сервисами", "Автоматизация обработки заявок", "Автоматизация отчётности",
];
const entries = (n:number, prefix="record") => Array.from({length:n}, (_,i)=>({id:prefix+"-"+i,title:"Public evidence "+i}));

test("exact 32 supplied offers, grouped without duplication into eight sets of four", () => {
  assert.equal(serviceCategories.length,8);
  assert.deepEqual(serviceCategories.map((group)=>group.items.length),[4,4,4,4,4,4,4,4]);
  assert.equal(new Set(serviceList.map(r=>r.id)).size,32);
  assert.deepEqual(serviceList.map(r=>r.name).sort(),[...expected].sort());
  assert.equal(serviceCategories.every((group)=>group.status==="verified"),true);
});
test("approved default proof is illustrative, messenger destinations are not invented", () => {
  assert.equal(org.name,"Raven Agency");
  assert.equal(org.publicContact,null);
  assert.equal(org.messengers.every((channel)=>!channel.authorized&&!channel.operationalDestination),true);
  assert.equal([...reviewFixtures,...workFixtures].every(item=>item.status==="illustrative"),true);
});
test("actual records take precedence, examples only occupy empty capacity", () => {
  const demos=entries(4,"demo");
  for (const n of [0,1,2,3,4,5,8,15]) {
    const records=entries(n);
    const display=availableCollection(records,demos,3);
    assert.deepEqual(display.slice(0,n),records);
    assert.equal(display.length,Math.max(n,3));
    assert.equal(display.filter(r=>r.id.startsWith("demo")).length,Math.max(3-n,0));
  }
});
test("duplicate identifiers never replace actual records", () => {
  const [a,b]=entries(2);
  assert.deepEqual(availableCollection([a,{...a,title:"duplicate"},b],[a,b],5),[a,b]);
});
test("empty, short, nominal, plus one and substantial overflow pages preserve every item", () => {
  for(const n of [0,1,2,4,5,8,9,15]) {
    const full=entries(n);
    const first=pageWindow(full,-1,4);
    assert.equal(first.current,0);
    assert.equal(first.pages,Math.max(1,Math.ceil(n/4)));
    const last=pageWindow(full,99,4);
    assert.equal(last.current,first.pages-1);
    const recovered=Array.from({length:first.pages},(_,i)=>pageWindow(full,i,4).items).flat();
    assert.deepEqual(recovered,full);
    assert.equal(pageWindow(full,-2,0).items.length,Math.min(n,1));
  }
  assert.equal(validPage(1,0,4),0);
});

test("vertical catalog walks in opposite directions across one fixed ring", () => {
  const records = entries(8);
  assert.deepEqual(cyclicWindow(records, -1, 4).items, [records[7], ...records.slice(0,3)]);
  assert.deepEqual(cyclicWindow(records, 1, 4).items, records.slice(1,5));
  for (const direction of [-1, 1]) {
    let index = 0;
    for (let step = 1; step <= 13 * records.length; step++) {
      index = ringIndex(index + direction, records.length);
      assert.equal(index, ringIndex(direction * step, records.length));
      assert.deepEqual(cyclicWindow(records, index, 4).items, [...records,...records].slice(index,index+4));
    }
    assert.equal(index, 0);
  }
  assert.deepEqual(cyclicWindow([], 8, 4).items, []);
  assert.deepEqual(cyclicWindow(records.slice(0,2), -3, 4).items, [records[1],records[0]]);
});
