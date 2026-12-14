import type { IconName } from "./data";

export function Icon({ name, className }: { name: IconName; className?: string }) {
  const shape = (() => {
    switch (name) {
      case "site": return <><rect x="4" y="4.3" width="16" height="12" rx="1.8"/><path d="M5 16.4l-2.8 3.2a.5.5 0 0 0 .4.8h18.8a.5.5 0 0 0 .4-.8L19 16.4M9 18.5h6"/></>;
      case "estimate": return <><path d="M7 3.8h7l4 4v12.4H7zM14 4v4h4M10 12h5m-5 3.7h5"/><path d="M5 7H3.5v13"/></>;
      case "user": return <><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="10" cy="10" r="2"/><path d="M6.7 16c.9-2.7 5.7-2.7 6.6 0M15.5 9.5h2.3m-2.3 3.3h2.3"/></>;
      case "platform": return <><rect x="3.5" y="4.5" width="17" height="15" rx="2.8"/><path d="M4 8.5h16M8 16.5h8v-4h-8zM9.8 12.5v-1a2.2 2.2 0 0 1 4.4 0v1"/></>;
      case "mini": return <><path d="M5 5.5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7L7 21v-3.5H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/><path d="M10 9l-2 2 2 2m4-4 2 2-2 2"/></>;
      case "operation": return <><path d="M4 6.8 12 3l8 3.8v10.5L12 21l-8-3.7zM4 7l8 4 8-4m-8 4v10M8 5l8 4"/></>;
      case "tools": return <><rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M4 8h16M8 12h3v3H8zm5 0h4m-4 3h4"/></>;
      case "link": return <><path d="m9.5 14.5 5-5m-7 7-1 .9a3 3 0 0 1-4.1-4.3l3.5-3.4a3 3 0 0 1 4.3 0m3.3 4.4.7.7a3 3 0 0 0 4.3 0l3.2-3.2a3.1 3.1 0 0 0-4.3-4.4l-1.6 1.6"/></>;
      case "bolt": return <path fill="currentColor" stroke="none" d="M13.5 1.9 4.8 14h6.4l-1.3 8.1L19.2 10H13z"/>;
      case "code": return <path d="m8 6-5 6 5 6m8-12 5 6-5 6m-2-14-4 16"/>;
      case "layers": return <><path d="m12 3 9 4.5-9 4.7-9-4.7zM3 12l9 4.7 9-4.7M3 16.5l9 4.5 9-4.5"/></>;
      case "arrow": return <path d="M4.5 12h14.8m-5-5 5 5-5 5"/>;
      case "chevron": return <path d="m9 6 6 6-6 6"/>;
      case "close": return <path d="m6 6 12 12M18 6 6 18"/>;
      case "menu": return <path d="M4 7h16M4 12h16M4 17h16"/>;
      case "chat": return <><path d="M6 4.5h12a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-6L6 20v-3.5a3 3 0 0 1-3-3v-6a3 3 0 0 1 3-3z"/><path d="M8 10.5h.2m3.8 0h.2m3.8 0h.2"/></>;
      case "pencil": return <path d="m4 20 1-5 10.5-10.5a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L9 19zm9.5-13.5 4 4"/>;
      case "check": return <><circle cx="12" cy="12" r="8.5"/><path d="m8 12 2.8 3 5.5-6"/></>;
      case "copy": return <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></>;
      case "mail": return <><rect x="4" y="5.6" width="16" height="12.8" rx="1.8"/><path d="m5 7 7 5 7-5"/></>;
      case "plane": return <path fill="currentColor" stroke="none" d="m3.7 11 15.6-6.1c.7-.2 1.2.3 1 1l-2.8 13c-.1.6-.6.7-1.2.3l-4.1-3.1-2 1.9c-.2.2-.4.2-.6-.1l-.5-4 7.6-6.8c.3-.3-.1-.4-.4-.2l-8.6 5.8-4-.9c-.6-.2-.6-.6 0-.8z"/>;
      case "phone": return <path d="M20 17.5v1a1.8 1.8 0 0 1-2 1.7A15 15 0 0 1 3.8 6a1.8 1.8 0 0 1 1.7-2h1c.8 0 1.5.6 1.7 1.4l.6 2.6c.1.6 0 1.2-.4 1.6l-1 1a10 10 0 0 0 6 6l1-1c.4-.4 1-.5 1.6-.4l2.5.6c.9.2 1.5.9 1.5 1.7z"/>;
      case "quote": return <path fill="currentColor" stroke="none" d="M5.2 7.6a5.8 5.8 0 0 0-2.3 4.6c0 2.3 1.5 3.6 3.4 3.6 1.7 0 3-1.2 3-3 0-1.4-1-2.4-2.6-2.5.3-1 .9-1.9 1.9-2.7L7.4 6A7 7 0 0 0 5.2 7.6zm10 0a5.8 5.8 0 0 0-2.3 4.6c0 2.3 1.5 3.6 3.4 3.6 1.7 0 3-1.2 3-3 0-1.4-1-2.4-2.6-2.5.3-1 .9-1.9 1.9-2.7L17.4 6a7 7 0 0 0-2.2 1.6z"/>;
    }
  })();
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{shape}</svg>;
}
