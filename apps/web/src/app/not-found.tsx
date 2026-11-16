import Link from "next/link";
export default function NotFound() {
  return (
    <main id="main" className="container empty-state">
      <p>404</p>
      <h1>Здесь пока нет события</h1>
      <p>Проверьте ссылку или найдите другую встречу в каталоге.</p>
      <Link className="button button-dark" href="/">
        В каталог
      </Link>
    </main>
  );
}
