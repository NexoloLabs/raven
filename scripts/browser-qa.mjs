/**
 * Runs on an actual production build, not a component stub.
 * QA_URL=http://127.0.0.1:3737 QA_OUT=/tmp/raven-proof npm run qa:browser
 */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const root=process.env.QA_URL ?? "http://127.0.0.1:3737";
const output=process.env.QA_OUT ?? "/tmp/raven-proof";
const shots=process.env.QA_SHOTS!=="0";
const profiles=[[1920,1080],[1815,867],[1536,864],[1440,900],[1366,768],[1280,720],[1024,768],[768,1024],[430,932],[390,844],[360,740],
  [1120,730],[1119,730],[961,760],[960,760],[761,900],[760,900],[759,900],[399,700],[400,700],[401,700],[1024,620],[844,390],
  [600,820],[601,820],[602,820],[899,900],[900,899],[900,900],[900,901],[901,900]];
const target=new Set(profiles.slice(0,11).map(d=>d.join("x")));
const requested=process.env.QA_PROFILES?.split(",")??[];
const runs=profiles.filter(s=>!requested.length||requested.includes(s.join("x")));
const data=[];
const fails=[];
const host=new URL(root);
let file;
const check=(condition,label,detail)=>{file.checks++;if(!condition) {const hit={profile:file.profile,label,detail};fails.push(hit);file.failures.push(hit);}};
await fs.mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,headless:true,
  args:["--no-sandbox","--disable-dev-shm-usage"]});
try {
  for (const [width,height] of runs){
    const profile=`${width}x${height}`;
    const touch=width<=760&&height>width;
    const dpr=width===390||width===1440?2:1;
    file={profile,touch,dpr,checks:0,failures:[],resources:[],assets:[],details:[],errors:[],outbound:[]};
    data.push(file);
    const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,hasTouch:touch,isMobile:touch,locale:"ru-RU",reducedMotion:width===360?"reduce":"no-preference",
      ...(width===360?{}:{permissions:["clipboard-read","clipboard-write"]})});
    const page=await ctx.newPage();
    page.setDefaultTimeout(5000);
    await page.addInitScript(()=> {
      globalThis.probe={lcp:[],cls:[],long:[],events:[]};
      const capture=(type,key,map)=> {
        try { new PerformanceObserver(e=>globalThis.probe[key].push(...e.getEntries().map(map))).observe({type,buffered:true,durationThreshold:16}); } catch {}
      };
      capture("largest-contentful-paint","lcp",e=>[e.startTime,e.element?.getAttribute("data-art"),e.element?.tagName,e.size,e.url]);
      capture("layout-shift","cls",e=>[e.value,e.hadRecentInput]);
      capture("longtask","long",e=>Math.round(e.duration));
      capture("event","events",e=>[e.name,Math.round(e.duration)]);
    });
    page.on("pageerror", e=>file.errors.push(String(e)));
    page.on("console", e=>{
      if(e.type()!=="error")return;
      if(e.text().includes("404")&&e.location().url===root+"/does-not-exist")return;
      file.errors.push("console: "+e.text()+" @ "+e.location().url);
    });
    page.on("request",r=>{if(!r.url().startsWith(host.origin)&&/^https?:/.test(r.url()))file.outbound.push(r.url())});
    const save=async(name)=>{if(shots) {
      await fs.mkdir(path.join(output,profile),{recursive:true});
      await page.screenshot({path:path.join(output,profile,name+".jpg"),quality:84,scale:"css",timeout:12000});
    }};
    const boxes=async()=>await page.evaluate(()=>{
      const ss=[".site-header",".hero",".hero__digital",".hero__agency",".hero__mascot",".hero__h1",".hero__actions",".hero__features"]
      const out={dims:[innerWidth,innerHeight],documentWidth:document.documentElement.scrollWidth,
        visualHeight:visualViewport?.height,scrollY,active:document.activeElement?.id,fonts:[...document.fonts].map(f=>[f.family,f.status])};
      for (const s of ss){const e=document.querySelector(s), b=e?.getBoundingClientRect(); if(b)out[s]=[b.x,b.y,b.width,b.height,b.right,b.bottom].map(n=>Number(n.toFixed(2)));}
      const a=document.querySelector("#hero-action")?.getBoundingClientRect();
      const hit=a&&document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);
      out.ctaHit=Boolean(hit?.closest("#hero-action"));
      return out;
    });
    const jump=async (selector)=>{await page.locator(selector).evaluate(el=>el.scrollIntoView({block:"start"}));await page.waitForTimeout(95);};
    const loaded=async (s)=> {
      const imgs=page.locator(s+" img");
      for (const el of await imgs.all()){
        if(await el.isVisible()) await el.evaluate(img=>{
          if(!img.complete) {img.loading="eager";}
          return Promise.race([img.decode().catch(()=>{}),new Promise(ok=>setTimeout(ok,1400))]);
        });
      }
    };
    try {
      const reply=await page.goto(root+"/",{waitUntil:"load",timeout:25000});
      check(reply?.status()===200,"production root 200",reply?.status());
      await page.evaluate(()=>document.fonts.ready);
      await loaded(".hero");
      await page.waitForTimeout(110);
      const fitted=await boxes();file.hero=fitted;
      const needFit=true;
      const available=fitted.visualHeight||height;
      check(fitted.documentWidth<=width+1,"no initial document width overflow",fitted.documentWidth);
      check(fitted.scrollY===0,"initial y=0",fitted.scrollY);
      if(needFit) for(const key of [".hero__digital",".hero__agency",".hero__mascot",".hero__h1",".hero__actions",".hero__features"]){
        const [x,y,w,h,r,b]=fitted[key];
        check(x>=-1&&y>=fitted[".site-header"][5]-1&&w>10&&h>8&&r<=width+1&&b<=available+1,"first viewport fit "+key,[x,y,w,h,r,b, available]);
      }
      if(needFit)check(fitted.ctaHit,"hero primary CTA is unobstructed",fitted.ctaHit);
      check(await page.locator("[data-scene]").count()===9,"nine content scenes");
      check(await page.locator("main > form, main #contact form").count()===0,"no inline form");
      check(await page.locator("h1").count()===1,"one semantic heading");
      check(await page.title()==="Raven Agency — сайты и цифровые системы для бизнеса","page title identity",await page.title());
      check(await page.locator("html").getAttribute("lang")==="ru","Russian declared");
      await save("01-hero");
      file.initial=await page.evaluate(()=>({
        ...globalThis.probe,
        resources:performance.getEntriesByType("resource").map(r=>[r.name,r.initiatorType,r.transferSize,r.duration]),
      }));
      if(target.has(profile)){
        for(const [i,name] of ["services","work","reviews","process","estimate","faq","contact","footer"].entries()){
          const s=`[data-scene="${name}"]`;
          await jump(s); await loaded(s);
          const all=await page.locator(s).evaluate(e=>({
            width:e.scrollWidth,client:e.clientWidth,
            images:[...e.querySelectorAll("img")].filter(i=>i.offsetWidth).map(i=>[i.dataset.art,i.complete,i.naturalWidth,i.naturalHeight,i.currentSrc]),
            anchors:[...e.querySelectorAll("button,a,summary")].filter(i=>i.offsetWidth).length,
          }));
          file.assets.push({name, ...all});
          check(all.width<=all.client+2,"section has no horizontal clipping: "+name,all.width);
          check(all.images.every(([,c,w,h])=>c&&w>0&&h>0),"all in-view slot bitmaps decode: "+name,all.images.filter(([,c,w,h])=>!c||!w||!h));
          await save(String(i+2).padStart(2,"0")+"-"+name);
          if(name==="work"||name==="services"){
            await page.evaluate((v)=>scrollBy(0,v), Math.round(height*.40));await page.waitForTimeout(80);await save(String(i+2).padStart(2,"0")+"-"+name+"-tail");
          }
        }
      }
      const drawer=page.locator("dialog");
      const select=page.locator("#request-service");
      const task=page.locator("#request-task");
      const draft=page.locator("#request-draft");
      const visibleTriggers=page.locator("[aria-haspopup='dialog']:visible");
      const hero=page.locator("#hero-action");
      const close=drawer.getByRole("button",{name:"Закрыть панель"});
      const next=page.getByRole("button",{name:"Следующие направления"});
      const prev=page.getByRole("button",{name:"Предыдущие направления"});
      await jump("#services");
      check(await page.locator("button.category[data-category]").count()===4,"catalog shows four directions");
      check(await prev.isEnabled()&&await next.isEnabled(),"both cyclic directions are available at start");
      const heads=await page.locator("button.category[data-category] strong").allTextContents();
      const assigned=page.locator("button.category[data-category]").nth(2);
      const groupLabel=await assigned.locator("strong").innerText();
      await assigned.click();
      check(await drawer.isVisible(),"category opens the single existing drawer");
      check(await select.locator("option:checked").innerText()===groupLabel,"category selected from card",groupLabel);
      check(await select.locator("option[value]:not([value=''])").count()===8&&await select.locator("optgroup").count()===0,"only eight main directions");
      check(await select.evaluate(el=>document.activeElement===el),"open focus placed in service picker");
      const choice=select.locator("option").last();
      const label=await choice.innerText();
      await select.selectOption(await choice.getAttribute("value"));
      check(await select.locator("option:checked").innerText()===label,"different direction can be selected in drawer",label);
      check(await drawer.evaluate(e => e.open && e.contains(document.activeElement)),"drawer state and accessible focus are immediate during visual motion");
      check(await page.locator("html").evaluate(e=>e.classList.contains("dialog-lock")),"native modal locks background");
      await save("11-drawer-form");
      await drawer.getByRole("button",{name:"Собрать черновик"}).click();
      check(await task.getAttribute("aria-invalid")==="true","empty task gives error");
      check(await drawer.getByRole("alert").isVisible(),"field error is visible");
      check(await task.evaluate(el=>document.activeElement===el),"field error restores input focus");
      await save("12-drawer-error");
      await task.fill("Нужен кабинет для клиентов, истории заказов и материалов.");
      await drawer.getByRole("button",{name:"Собрать черновик"}).click();
      check(await draft.isVisible(),"draft forms without external send");
      check((await draft.inputValue()).includes(label),"draft retains selected service");
      check(await drawer.getByRole("heading",{name:"Ваш черновик"}).evaluate(el=>document.activeElement===el),"draft focuses result heading");
      await draft.fill("Проверочный черновик без отправки");
      for (const m of ["Telegram","MAX","WhatsApp"]){
        const mb=drawer.getByRole("button",{name:new RegExp(m)});
        await mb.click();
        check((await drawer.getByRole("status").innerText()).includes("Заявка не отправлена"),m+" explicitly demonstration only");
      }
      check(await drawer.locator("a[href^='https:']").count()===0,"no unverified contact deep links");
      if(width===360)await page.evaluate(()=>Object.defineProperty(navigator,"clipboard",{value:{writeText:()=>Promise.reject(Error("denied"))},configurable:true}));
      await drawer.getByRole("button",{name:"Скопировать"}).click();
      if(width===360){
        await drawer.getByRole("status").filter({hasText:"Текст выделен"}).waitFor();
        check((await drawer.getByRole("status").innerText()).includes("Текст выделен"),"clipboard denial gives manual path");
        check(await draft.evaluate(e=>e.selectionEnd-e.selectionStart)>5,"manual copy selects draft text");
      } else {
        await drawer.getByRole("status").filter({hasText:"Черновик скопирован"}).waitFor();
        check((await drawer.getByRole("status").innerText()).includes("Черновик скопирован"),"clipboard flow acknowledges copy only");
        check(await page.evaluate(()=>navigator.clipboard.readText())==="Проверочный черновик без отправки","actual editable clipboard text");
      }
      await save("13-drawer-draft");
      await drawer.getByRole("button",{name:"Изменить поля"}).click();
      check((await task.inputValue()).startsWith("Нужен кабинет"),"back retains draft inputs");
      await page.keyboard.press("Escape");
      await drawer.waitFor({state:"hidden"});
      check(!await drawer.isVisible(),"Escape closes and settles drawer");
      check(await assigned.evaluate(el=>document.activeElement===el),"Escape restores exact opener");
      await next.click();
      check(await page.locator("button.category[data-category]").count()===4,"cyclic window always has four cards");
      const second=await page.locator("button.category[data-category] strong").allTextContents();
      check(second.length===4&&second.every(x=>!heads.includes(x)),"all four cards advance to the other fixed batch",second);
      check(await next.isEnabled()&&await prev.isEnabled(),"both directions stay active");
      await save("14-catalog-next");
      await prev.click();
      check(JSON.stringify(await page.locator("button.category[data-category] strong").allTextContents())===JSON.stringify(heads),"catalog reversal exact");
      await prev.click();
      check(JSON.stringify(await page.locator("button.category[data-category] strong").allTextContents())===JSON.stringify(second),"previous wraps from first into the same complete alternate batch");
      await next.click();
      check(JSON.stringify(await page.locator("button.category[data-category] strong").allTextContents())===JSON.stringify(heads),"reverse from wrap exact");
      check(await page.locator("#services .all-services, #services .catalog__count, #service-detail, #services .catalog__nav").count()===0,"old visible selector, count and lower lists entirely removed");
      check(await page.locator(".catalog__step").count()===2,"two vertical controls only");
      check(await page.locator(".proof-screen > #reviews, .proof-screen > #process").count()===2,"shared reviews/process scene retains both anchors");
      const questions=page.locator(".faq__items details");
      for(const q of await questions.all()){
        await q.locator("summary").click();
        check(await q.getAttribute("open")!==null,"FAQ native summary opens immediately");
        await q.locator("p").waitFor({state:"visible"});
        check(await q.locator("p").isVisible(),"FAQ answer visible after intrinsic reveal begins");
        await q.locator("summary").press("Enter");
        check(await q.getAttribute("open")===null,"FAQ keyboard closes");
      }
      await questions.first().locator("summary").click();
      await save("16-faq-expanded");
      await questions.first().locator("summary").click();
      const href=page.locator(".hero__actions a");
      await jump(".hero");
      await href.click();
      check(page.url().endsWith("#work"),"hero secondary goes to work anchor",page.url());
      const header=page.locator(".site-header");
      await page.waitForFunction(()=>window.scrollY>42&&document.querySelector(".site-header")?.getAttribute("data-scrolled")==="true");
      check(await header.getAttribute("data-scrolled")==="true","scrolled header remains readable");
      const headbox=await header.boundingBox();
      check(headbox&&Math.abs(headbox.y)<2,"sticky header available past hero",headbox);
      const firstLink=width<=760?page.locator(".menu-button"):page.locator(".site-nav a").first();
      if(width<=760){
        await firstLink.click();
        check(await firstLink.getAttribute("aria-expanded")==="true","mobile menu state");
        await page.locator(".mobile-nav a").first().waitFor({state:"visible"});
        check(await page.locator(".mobile-nav a:visible").count()===5,"compact menu lists five lead anchors",await page.locator(".mobile-nav a:visible").count());
        await save("17-mobile-menu");
        await page.locator(".mobile-nav a").first().click();
        check(await firstLink.getAttribute("aria-expanded")==="false","mobile link closes menu");
        check(page.url().endsWith("#services"),"mobile nav directs to services");
      } else {
        await firstLink.click();
        check(page.url().endsWith("#services"),"desktop nav directs to services");
      }
      for(const id of ["#contact button[aria-haspopup]","footer button[aria-haspopup]","#hero-action"]){
        const link=page.locator(id);
        await link.click();
        check(await drawer.isVisible(),"dialog opens from "+id);
        check(await select.inputValue()==="","general CTA does not preselect a direction "+id);
        check(await task.evaluate(el=>document.activeElement===el),"general CTA focuses the task "+id);
        if(id==="#contact button[aria-haspopup]" && width>760){
          await drawer.evaluate(async element => {
            for (const motion of element.getAnimations()) await motion.finished.catch(() => {});
          });
          const d=await drawer.boundingBox();
          const innerEdge=await page.evaluate(()=>document.documentElement.clientWidth);
          check(d&&d.width<width&&Math.abs(d.x+d.width-innerEdge)<2,"right drawer and usable backdrop",[d,innerEdge]);
          await page.mouse.click(10,Math.floor(height/2));
          await drawer.waitFor({state:"hidden"});
          check(!await drawer.isVisible(),"genuine backdrop click dismisses");
        } else await close.click();
        await drawer.waitFor({state:"hidden"});
        check(!await drawer.isVisible(),"close returns to page "+id);
        check(await link.evaluate(el=>document.activeElement===el),"restores CTA focus "+id);
      }
      if(["1440x900","390x844","360x740","844x390"].includes(profile)){
        await hero.click();
        for(let i=0;i<10;i++){
          await page.keyboard.press("Tab");
          check(await drawer.evaluate(e=>e.contains(document.activeElement)||document.activeElement===document.body),"keyboard stays in native modal");
        }
        if(profile!=="844x390"){
          const a=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
          file.axeDrawer=a.violations.map(r=>[r.id,r.nodes.map(n=>n.target)]);check(a.violations.length===0,"automated drawer WCAG scan",file.axeDrawer);
        }
        await close.click();
        if(profile!=="844x390"){
          const a=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
          file.axePage=a.violations.map(r=>[r.id,r.nodes.map(n=>n.target)]);check(a.violations.length===0,"automated page WCAG scan",file.axePage);
        }
      }
      if(touch&&profile==="390x844"){
        await hero.tap();
        check(await drawer.isVisible(),"actual touch opens");
        await close.tap();
        await drawer.waitFor({state:"hidden"});
        check(!await drawer.isVisible(),"actual touch closes");
      }
      check(await visibleTriggers.count()>=7,"active functional triggers present");
      check(file.outbound.length===0,"no network chat/send/tracking calls",file.outbound);
      if(profile==="1440x900"||profile==="390x844"){
        const storage=await page.evaluate(()=>[localStorage.length,sessionStorage.length,document.cookie]);
        check(storage[0]===0&&storage[1]===0&&!storage[2],"no saved lead data",storage);
        const missed=await page.goto(root+"/does-not-exist",{waitUntil:"load",timeout:15000});
        check(missed?.status()===404,"unknown route HTTP404",missed?.status());
        check(await page.getByRole("heading",{name:/не найдена/i}).isVisible(),"styled 404 status readable");
        await save("18-404");
        await page.getByRole("link",{name:/главн/i}).click();
        await page.waitForURL(u=>u.pathname==="/");
        check(new URL(page.url()).pathname==="/","404 recovery works");
      }
      file.final=await page.evaluate(()=>globalThis.probe);
      check(file.errors.length===0,"no page or hydration errors",file.errors);
    } catch (e) {
      check(false,"uncaught QA interaction",String(e));
      await save("unexpected-state").catch(()=>{});
    } finally {await ctx.close();}
    console.log(`${profile} ${file.checks} checks, ${file.failures.length} failure(s)`);
    if(file.failures.length) console.log(file.failures);
  }
} finally {
  await browser.close();
  await fs.writeFile(path.join(output,"browser-results.json"),JSON.stringify({root,profiles:data,failures:fails,total:data.reduce((a,b)=>a+b.checks,0)},null,2));
}
assert.equal(fails.length,0,JSON.stringify(fails.slice(0,12)));
