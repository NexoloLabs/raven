import Link from "next/link";
import { org } from "./data";

export default function NotFound() {
  return <main className="not-found"><p>{org.name}</p><h1>Страница не найдена</h1><p>Основные разделы и обсуждение проекта доступны на главной.</p><Link className="button button--lime" href="/">Вернуться на главную</Link></main>;
}
