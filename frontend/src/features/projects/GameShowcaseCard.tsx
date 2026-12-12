"use client";

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { BoardItemCaption } from '../board/BoardItemCaption';
import type { GameShowcase } from '../../../../shared/types';
import { safeUrl } from '../../services/api';
import './board-games.css';

/** A separate, persistent game on the board. Camera focus reveals its caption. */
export function GameShowcaseCard({ game, index, mobile, selected, select }: {
  game: GameShowcase;
  index: number;
  mobile: { row: number; style: Record<string, number> };
  selected: boolean;
  select: (button: HTMLButtonElement, keyboard: boolean) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reduced = useReducedMotion();
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [covered, setCovered] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [manualPlay, setManualPlay] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const position = game.boardPosition || { x: -800, y: index * 620, width: 440, height: 248 };
  const source = game.gameplayVideo?.startsWith('/assets/') ? game.gameplayVideo : safeUrl(game.gameplayVideo);
  const canPlay = visible && !covered && !paused && (!reduced || manualPlay);

  useEffect(() => {
    const node = root.current!;
    const board = node.closest('.board');
    const preload = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNear(true);
    }, { root: board, rootMargin: '200px' });
    const visibility = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { root: board });
    const cover = () => {
      const focused = board?.getAttribute('data-game-focused');
      setCovered(document.hidden || !!node.closest('[inert]') || (!!focused && focused !== game.id));
    };
    const overlays = new MutationObserver(cover);
    const main = node.closest('main');
    if (main) overlays.observe(main, { subtree: true, attributes: true, attributeFilter: ['inert', 'data-game-focused'] });
    preload.observe(node); visibility.observe(node);
    document.addEventListener('visibilitychange', cover);
    cover();
    return () => {
      preload.disconnect(); visibility.disconnect(); overlays.disconnect();
      document.removeEventListener('visibilitychange', cover);
    };
  }, []);
  useEffect(() => {
    if (source && near && (!reduced || manualPlay)) setLoaded(true);
  }, [source, near, reduced, manualPlay]);
  useEffect(() => {
    const media = video.current;
    if (!media || !loaded || failed) return;
    let disposed = false;
    if (canPlay) {
      media.muted = true;
      void media.play().then(() => { if (!disposed) setBlocked(false); })
        .catch(() => { if (!disposed) setBlocked(true); });
    } else media.pause();
    return () => { disposed = true; };
    // Camera selection and caption animation never restart or replace the video.
  }, [canPlay, loaded, failed, attempt]);

  const playLabel = paused || blocked || (reduced && !manualPlay) ? 'Play preview' : 'Pause preview';
  return (
    <div ref={root} className="board-game board-item" data-selected={selected}
      data-mobile-row={mobile.row} style={{
      ...mobile.style,
      left: `${position.x / 19.2}vw`, top: `${position.y / 19.2}vw`,
      width: `clamp(145px, ${position.width / 19.2}vw, ${position.width}px)`,
      aspectRatio: `${position.width} / ${position.height}`,
    }}>
      <button className="project-card board-game-trigger" data-game-id={game.id} data-board-item-id={game.id}
        aria-label={`Explore game: ${game.title}`} aria-expanded={selected}
        onClick={event => select(event.currentTarget, event.detail === 0)}
        onFocus={event => { if (event.currentTarget.matches(':focus-visible')) select(event.currentTarget, true); }}>
        <img src={game.poster.src} alt={game.poster.alt} draggable={false} />
        {source && <video ref={video} className="board-game-video" src={loaded ? source : undefined}
          poster={game.poster.src} muted autoPlay={!reduced && canPlay} loop playsInline preload="none"
          aria-hidden="true" tabIndex={-1} onError={() => setFailed(true)} />}
      </button>
      <BoardItemCaption category={`GAME / ${game.genre}`} title={game.title}
        description={game.description} selected={selected}>
        <p className="board-game-meta" data-crt-text>
          {[game.engine, ...game.technologies.filter(t => t !== game.engine)].filter(Boolean).join(' · ')}
        </p>
        {(!source || failed || game.placeholder) && <p className="board-game-status" data-crt-text>
          {failed ? 'Preview unavailable · poster shown' : game.placeholder ? 'Placeholder · gameplay and details pending' : 'Gameplay to be added'}
        </p>}
        <div className="board-game-actions">
          {source && !failed && <button data-board-control data-crt-text tabIndex={selected ? 0 : -1}
            aria-label={`${playLabel}: ${game.title}`} onClick={() => {
              if (playLabel === 'Play preview') {
                setPaused(false); setManualPlay(true); setBlocked(false); setAttempt(value => value + 1);
              } else setPaused(true);
            }}>{playLabel}</button>}
          {safeUrl(game.projectUrl) && <a data-board-control data-crt-text tabIndex={selected ? 0 : -1} href={game.projectUrl} target="_blank" rel="noreferrer">View project ↗</a>}
          {safeUrl(game.sourceUrl) && <a data-board-control data-crt-text tabIndex={selected ? 0 : -1} href={game.sourceUrl} target="_blank" rel="noreferrer">Source code ↗</a>}
        </div>
      </BoardItemCaption>
    </div>
  );
}
