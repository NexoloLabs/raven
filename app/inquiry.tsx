"use client";

import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState } from "react";
import type { FormEvent, MouseEvent, ReactNode } from "react";
import { org, serviceCategories } from "./data";
import type { Messenger } from "./data";
import { Icon } from "./icons";

type Intent = { categoryId?: string; workTitle?: string };
type InquiryAction = (element: HTMLElement, intent?: Intent) => void;
const InquiryContext = createContext<InquiryAction>(() => {});
export function useInquiry() { return useContext(InquiryContext); }
type FormState = { categoryId: string; task: string; contact: string };
const empty: FormState = { categoryId: "", task: "", contact: "" };

export function InquiryTrigger({ children = org.primaryLabel, className = "button button--lime", arrow = true, intent, id }: {
  children?: ReactNode; className?: string; arrow?: boolean; intent?: Intent; id?: string;
}) {
  const open = useInquiry();
  return <button id={id} type="button" className={className} aria-haspopup="dialog" aria-controls="inquiry-drawer"
    onClick={(event) => open(event.currentTarget, intent)}>
    <span>{children}</span>{arrow && <Icon name="arrow" className="button__icon" />}
  </button>;
}

const draftFor = (form: FormState, context: string) => {
  const category = serviceCategories.find((group) => group.id === form.categoryId)?.label;
  return [
    org.name + ". Обращение по проекту",
    category ? "Направление: " + category : "",
    context ? "Пример решения: " + context : "",
    "Задача: " + form.task.trim(),
    form.contact.trim() ? "Контакт для ответа: " + form.contact.trim() : "",
  ].filter(Boolean).join("\n");
};

const destination = (channel: Messenger) => {
  if (!channel.authorized || !channel.operationalDestination) return null;
  try {
    const url = new URL(channel.operationalDestination);
    const allowed = {
      telegram: new Set(["t.me"]),
      whatsapp: new Set(["wa.me", "api.whatsapp.com"]),
      max: new Set(["max.ru"]),
    };
    return url.protocol === "https:" && allowed[channel.id].has(url.hostname) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
};

export function InquiryProvider({ children }: { children: ReactNode }) {
  const panel = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const taskField = useRef<HTMLTextAreaElement>(null);
  const serviceField = useRef<HTMLSelectElement>(null);
  const focusService = useRef(false);
  const draftField = useRef<HTMLTextAreaElement>(null);
  const statusHeading = useRef<HTMLHeadingElement>(null);
  const backDown = useRef(false);
  const [values, setValues] = useState<FormState>(empty);
  const [work, setWork] = useState("");
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"form" | "draft">("form");
  const [validation, setValidation] = useState("");
  const [draft, setDraft] = useState("");
  const [platform, setPlatform] = useState<Messenger["id"] | null>(null);
  const [feedback, setFeedback] = useState("");

  const start = useCallback<InquiryAction>((trigger, intent) => {
    opener.current = trigger;
    setStep("form");
    setValidation("");
    setFeedback("");
    setPlatform(null);
    const group = serviceCategories.find((choice)=>choice.id===intent?.categoryId);
    focusService.current = Boolean(group);
    setValues(previous => ({ ...previous, categoryId: group?.id ?? "" }));
    setWork(intent?.workTitle ?? "");
    setOpen(true);
  }, []);

  useLayoutEffect(() => {
    const dialog = panel.current;
    if (!dialog || !open) return;
    const fixGutter=()=>dialog.style.setProperty("--modal-gutter",Math.max(0,window.innerWidth - document.querySelector("body")!.getBoundingClientRect().right)+"px");
    fixGutter();
    if (!dialog.open) dialog.showModal();
    window.addEventListener("resize",fixGutter);
    const bookmark = opener.current;
    document.documentElement.classList.add("dialog-lock");
    document.documentElement.dataset.ravenDialog = "true";
    document.dispatchEvent(new Event("raven:dialog"));
    return () => {
      document.documentElement.classList.remove("dialog-lock");
      delete document.documentElement.dataset.ravenDialog;
      document.dispatchEvent(new Event("raven:dialog"));
      window.removeEventListener("resize",fixGutter);
      if (dialog.open) dialog.close();
      bookmark?.focus({ preventScroll: true });
    };
  },[open]);

  useLayoutEffect(() => {
    if (!open) return;
    if (step === "draft") statusHeading.current?.focus({preventScroll:true});
    else if (focusService.current) {
      focusService.current = false;
      serviceField.current?.focus({preventScroll:true});
    } else taskField.current?.focus({preventScroll:true});
  }, [open, step]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!values.task.trim()) {
      setValidation("Коротко опишите, какую задачу нужно решить.");
      taskField.current?.focus();
      return;
    }
    setValidation("");
    setFeedback("");
    setDraft(draftFor(values, work));
    setPlatform(null);
    setStep("draft");
  }

  const outside = (event: MouseEvent<HTMLDialogElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  };
  async function copyDraft() {
    if (!draft.trim()) {
      setFeedback("В черновике нет текста. Добавьте описание задачи.");
      draftField.current?.focus();
      return;
    }
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(draft);
      setFeedback("Черновик скопирован. Заявка не отправлена.");
    } catch {
      draftField.current?.focus();
      draftField.current?.select();
      setFeedback("Текст выделен. Скопируйте его с клавиатуры или через меню устройства.");
    }
  }

  return <InquiryContext.Provider value={start}>
    {children}
    <dialog
      ref={panel} id="inquiry-drawer" className="inquiry-drawer" aria-label="Обсудить проект"
      onCancel={(event) => { event.preventDefault(); setOpen(false); }}
      onPointerDown={(event) => {
        backDown.current = event.target === event.currentTarget && outside(event as unknown as MouseEvent<HTMLDialogElement>);
      }}
      onPointerCancel={() => { backDown.current = false; }}
      onClick={(event) => {
        if (backDown.current && event.target === event.currentTarget && outside(event)) setOpen(false);
        backDown.current = false;
      }}>
      <div className="inquiry-drawer__sheet" data-panel-step={step}>
        <header className="inquiry-drawer__head">
          <div className="inquiry-drawer__head-copy">
            <p className="drawer-kicker">{org.name}</p>
            <h2 tabIndex={step === "draft" ? -1 : undefined} ref={statusHeading}>
              {step === "form" ? "Обсудить проект" : "Ваш черновик"}
            </h2>
          </div>
          <button type="button" className="icon-button drawer-close" aria-label="Закрыть панель" onClick={() => setOpen(false)}><Icon name="close"/></button>
        </header>
        {step === "form" ? <form noValidate onSubmit={submit} className="inquiry-drawer__body">
          <p>Опишите задачу: что хотите запустить или улучшить и какие требования уже есть.</p>
          {work && <p className="drawer-context">Пример решения: {work}</p>}
          <div className="field">
            <label htmlFor="request-service">Услуга</label>
            <select id="request-service" ref={serviceField} value={values.categoryId} onChange={(event) => {
              setValues({ ...values, categoryId: event.target.value });
              setWork("");
            }}>
              <option value="">Пока не выбрана</option>
              {serviceCategories.map(group => <option key={group.id} value={group.id}>{group.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="request-task">Ваша задача</label>
            <textarea required id="request-task" ref={taskField} rows={5} maxLength={2400} value={values.task}
              aria-invalid={Boolean(validation)} aria-describedby={validation ? "request-task-error" : "request-task-hint"}
              onChange={(event) => {
                setValues({ ...values, task: event.target.value });
                if (validation && event.target.value.trim()) setValidation("");
              }} />
            {validation ? <span id="request-task-error" className="field-error" role="alert">{validation}</span> :
              <span id="request-task-hint" className="field-help">Не указывайте пароли или данные ваших клиентов.</span>}
          </div>
          <div className="field">
            <label htmlFor="request-contact">Контакт для ответа <span>необязательно</span></label>
            <input id="request-contact" type="text" maxLength={120} autoComplete="off" value={values.contact}
              onChange={(event) => setValues({ ...values, contact: event.target.value })} />
          </div>
          <button type="submit" className="button button--lime"><span>Собрать черновик</span><Icon name="arrow" className="button__icon"/></button>
          <p className="drawer-note">Черновик останется в этой панели. Ничего не отправляется автоматически.</p>
        </form> : <div className="inquiry-drawer__body">
          <p className="drawer-note">Заявка не отправлена. Текст можно проверить и отредактировать перед копированием.</p>
          <div className="field">
            <label htmlFor="request-draft">Текст обращения</label>
            <textarea id="request-draft" ref={draftField} value={draft} rows={7} maxLength={3500} onChange={(event) => { setDraft(event.target.value); setFeedback(""); }}/>
          </div>
          <div className="draft-actions">
            <button type="button" className="button button--lime" onClick={copyDraft}><span>Скопировать</span><Icon name="copy"/></button>
            <button type="button" className="button button--outline" onClick={() => {setStep("form");setFeedback("");}}>Изменить поля</button>
          </div>
          <fieldset className="messengers">
            <legend>Вариант связи</legend>
            <p id="request-messenger-info">Демонстрационные каналы. Чат не открывается и сообщение не отправляется.</p>
            <div className="messengers__buttons">
              {org.messengers.map((channel) => {
                const href = destination(channel);
                return href ? <a key={channel.id} className="messenger" href={href} target="_blank" rel="noopener noreferrer">{channel.label}</a> :
                  <button type="button" className="messenger" key={channel.id} aria-pressed={platform === channel.id}
                    aria-describedby="request-messenger-info" onClick={() => {
                      setPlatform(channel.id);
                      setFeedback(channel.label + ": демонстрационный вариант. Черновик можно скопировать. Заявка не отправлена.");
                    }}>{channel.label}<small>Демо</small></button>;
              })}
            </div>
          </fieldset>
          <p role="status" className="drawer-status" aria-live="polite">{feedback}</p>
        </div>}
      </div>
    </dialog>
  </InquiryContext.Provider>;
}
