import { GameEvent } from '../../types/game';
import { CRISIS_EVENTS } from './crisisEvents';
import { DILEMMA_EVENTS } from './dilemmaEvents';
import { EXTENDED_EVENTS } from './extendedEvents';
import { GLOBAL_EVENTS } from './globalEvents';
import { OPPORTUNISTIC_EVENTS } from './opportunisticEvents';

export const ALL_EVENTS: GameEvent[] = [
  ...OPPORTUNISTIC_EVENTS,
  ...DILEMMA_EVENTS,
  ...CRISIS_EVENTS,
  ...GLOBAL_EVENTS,
  ...EXTENDED_EVENTS,
];

export function getEventById(id: string): GameEvent | undefined {
  return ALL_EVENTS.find((e) => e.id === id);
}
