import { useEffect } from "react";
import type { Profile, Project } from "../../../../shared/types";
import { safeUrl } from '../../services/api';
import { useBoard } from "./useBoard";
import { Identity, type ArtworkOrigin } from "../television/Identity";
import { GameShowcaseCard } from '../projects/GameShowcaseCard';
import { BoardItemCaption } from './BoardItemCaption';
export function Board({ projects, profile, resetKey, pan, zoomCommand, onSelected, openIdentity }: {
  projects: Project[]; profile: Profile; resetKey: number;
  pan: { x: number; y: number }; zoomCommand: { factor: number; key: number };
  onSelected: (id: string | null) => void;
  openIdentity: (origin: ArtworkOrigin) => void;
}) {
  const board = useBoard(resetKey);
  const { setView, zoom, focusedGame } = board;
  useEffect(() => { setView(v => ({ ...v, x: v.x + pan.x, y: v.y + pan.y })); }, [pan]);
  useEffect(() => { if (zoomCommand.key) zoom(zoomCommand.factor); }, [zoomCommand]);
  useEffect(() => { onSelected(focusedGame); }, [focusedGame, onSelected]);
  const select = (button: HTMLButtonElement, keyboard: boolean) => {
    if (!board.dragged.current || keyboard) board.focusGame(button);
  };
  return <div className="board" data-game-focused={focusedGame || undefined} tabIndex={-1}
    ref={board.element} {...board.handlers} aria-label="Draggable project board">
    <div className="board-world">
      <Identity profile={profile} open={(origin, keyboard) => {
        if (!board.dragged.current || keyboard) openIdentity(origin);
      }} />
      {projects.map(p => p.games?.length ? p.games.map((game, index) =>
        <GameShowcaseCard key={game.id} game={game} index={index}
          selected={focusedGame === game.id} select={select} />
      ) : <div key={p.id} className="board-item board-project" data-selected={focusedGame === p.id}
        style={{ left: p.position.x / 19.2 + 'vw', top: p.position.y / 19.2 + 'vw',
          width: (p.boardPreview?.width || 300) / 19.2 + 'vw',
          aspectRatio: `${p.boardPreview?.width || 300} / ${p.boardPreview?.height || 210}` }}>
        <button className="project-card board-project-trigger" data-project-id={p.id} data-board-item-id={p.id}
          aria-label={`Explore project: ${p.title}`} aria-expanded={focusedGame === p.id}
          onClick={e => select(e.currentTarget, e.detail === 0)}
          onFocus={e => { if (e.currentTarget.matches(':focus-visible')) select(e.currentTarget, true); }}>
          <img src={p.boardPreview?.src || p.thumbnail.src} alt={p.boardPreview?.alt || p.thumbnail.alt} draggable={false} />
        </button>
        <BoardItemCaption category={p.category} title={p.title} description={p.description} selected={focusedGame === p.id}>
          <p className="board-game-meta" data-crt-text>{p.technologies.join(' / ')}</p>
          <div className="board-game-actions">
            {safeUrl(p.liveUrl) && <a data-board-control data-crt-text tabIndex={focusedGame === p.id ? 0 : -1} href={p.liveUrl} target="_blank" rel="noreferrer">Live project ↗</a>}
            {safeUrl(p.sourceUrl) && <a data-board-control data-crt-text tabIndex={focusedGame === p.id ? 0 : -1} href={p.sourceUrl} target="_blank" rel="noreferrer">Source code ↗</a>}
          </div>
        </BoardItemCaption>
      </div>)}
    </div>
    <output className="zoom-readout" aria-label="Board zoom">{Math.round(board.view.scale * 100)}%</output>
  </div>;
}
