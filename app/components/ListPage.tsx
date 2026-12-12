import type { ReactNode } from "react";

export function ListPage({ title, description, eyebrow, landscape, children }: {
  title: string; description: string; eyebrow?: string; landscape?: boolean; children: ReactNode;
}) {
  return <main id="main-content" tabIndex={-1} className="list-page">
    {landscape && <div className="archive-page__haze" aria-hidden="true" />}
    <div className="list-page__inner content-frame">
      <header className="list-page__intro">
        {eyebrow && <p className="list-page__eyebrow">{eyebrow}</p>}
        <h1 className="title-balance">{title}</h1>
        <p className="list-page__description">{description}</p>
      </header>
      {children}
    </div>
  </main>;
}
