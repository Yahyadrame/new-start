'use client';

import { useRef, useState, type MouseEvent, type PointerEvent } from 'react';

/** Distance, en pixels, au-delà de laquelle un glissement vers le bas ferme l'écran. */
export const CLOSE_DISTANCE = 120;
/** En dessous, c'est un toucher : le glissement ne démarre pas. */
const DRAG_START = 8;

/**
 * Glisser vers le bas pour fermer, comme sur WhatsApp ou iPhone : l'écran suit le doigt,
 * puis se ferme au-delà de `CLOSE_DISTANCE` ou revient en place.
 */
export function useSwipeDown(onClose: () => void) {
  const [dy, setDy] = useState(0);
  const start = useRef<number | null>(null);
  const dragged = useRef(false);

  const onPointerDown = (e: PointerEvent) => {
    start.current = e.clientY;
    dragged.current = false;
  };
  const onPointerMove = (e: PointerEvent) => {
    if (start.current === null) return;
    const delta = e.clientY - start.current;
    if (!dragged.current && delta > DRAG_START) {
      dragged.current = true;
      // Le doigt peut quitter l'écran du lecteur : on continue de le suivre.
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    if (dragged.current) setDy(Math.max(0, delta));
  };
  const end = (closeIfFar: boolean) => {
    if (start.current === null) return;
    start.current = null;
    if (closeIfFar && dy > CLOSE_DISTANCE) onClose();
    else setDy(0);
  };
  // Un glissement ne doit pas compter comme un toucher sur « suivant » ou « précédent ».
  const onClickCapture = (e: MouseEvent) => {
    if (!dragged.current) return;
    dragged.current = false;
    e.stopPropagation();
    e.preventDefault();
  };

  return {
    dy,
    dragging: start.current !== null && dy > 0,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: () => end(true),
      onPointerCancel: () => end(false),
      onClickCapture,
    },
  };
}
