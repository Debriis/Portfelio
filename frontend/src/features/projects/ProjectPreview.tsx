import type { Project } from '../../../../shared/types';
import { useState } from 'react';

/** The same media stays mounted while the phone stack opens on hover or selection. */
export function ProjectPreview({ project, selected, select }: {
  project: Project; selected: boolean;
  select: (button: HTMLButtonElement, keyboard: boolean) => void;
}) {
  const preview = project.boardPreview;
  const screens = preview?.screens || [];
  const [active, setActive] = useState(Math.max(0, screens.length - 1));
  const previous = (active + screens.length - 1) % screens.length;
  const next = (active + 1) % screens.length;
  const order = [...new Set([previous, next, active])].filter(index => index !== active).concat(active);
  return <>
    <button className={`project-card board-project-trigger${preview?.shape === 'phone' ? ' preview-phone-stack' : ''}`}
      data-project-id={project.id} data-board-item-id={project.id}
      aria-label={`Explore project: ${project.title}`} aria-expanded={selected}
      onClick={e => select(e.currentTarget, e.detail === 0)}
      onFocus={e => { if (e.currentTarget.matches(':focus-visible')) select(e.currentTarget, true); }}
      onKeyDown={e => {
        if (!selected || !screens.length || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        e.preventDefault(); e.stopPropagation();
        setActive(e.key === 'ArrowLeft' ? previous : next);
      }}>
      {screens.length ? <div className="project-phone-stack">
        {order.map((index, position) => <img key={screens[index].src}
          className="project-phone" data-phone-slot={index === active ? 'front' : position === 0 ? 'left' : 'right'}
          src={screens[index].src} alt={index === active ? screens[index].alt : ''}
          draggable={false} decoding="async" />)}
      </div> : <img src={preview?.src || project.thumbnail.src}
        alt={preview?.alt || project.thumbnail.alt} draggable={false} decoding="async" />}
    </button>
    {screens.length > 1 && <>
      <button className="phone-select phone-select-left" data-board-control
        aria-label={`Show previous screen for ${project.title}`} disabled={!selected}
        tabIndex={selected ? 0 : -1} onClick={() => setActive(previous)} />
      <button className="phone-select phone-select-right" data-board-control
        aria-label={`Show next screen for ${project.title}`} disabled={!selected}
        tabIndex={selected ? 0 : -1} onClick={() => setActive(next)} />
      <span className="sr-only" aria-live="polite">{selected ? `Screen ${active + 1} of ${screens.length}` : ''}</span>
    </>}
  </>;
}
