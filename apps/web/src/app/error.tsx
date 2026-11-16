"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="container empty-state">
      <h1>Не удалось открыть страницу</h1>
      <p>Попробуйте ещё раз через несколько секунд.</p>
      <button className="button button-dark" onClick={reset}>
        Попробовать снова
      </button>
    </main>
  );
}
