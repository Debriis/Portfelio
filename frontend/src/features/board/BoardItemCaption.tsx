import type { ReactNode } from 'react';

/** Shared hover labels and selected-item composition, also sampled by the CRT. */
export function BoardItemCaption({ category, title, description, selected, children }: {
  category: string; title: string; description: string; selected: boolean; children?: ReactNode;
}) {
  return <>
    <p className="board-item-category" data-crt-text aria-hidden={!selected}>{category}</p>
    <div className="board-item-caption">
      <div className="board-item-title">
        <h2 data-crt-text aria-hidden={!selected}>{title}</h2>
      </div>
      <div className="board-item-details" aria-hidden={!selected}>
        <p className="board-item-description" data-crt-text>{description}</p>
        {children}
      </div>
    </div>
  </>;
}
