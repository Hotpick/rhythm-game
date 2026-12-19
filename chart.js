import { BEAT } from './music.js';

export const ACTIONS = [
  { key: 'A', name: 'Блок зліва', color: '#67d6d1', icon: 'M12 3 4 6v6c0 4 4 7 8 9V3Zm4 4 4 2v3c0 3-2 5-4 6' },
  { key: 'S', name: 'Катана', color: '#ff6663', icon: 'm4 20 5-5m-2-2 4 4m-2-2L18 4l3-1-1 4-9 10' },
  { key: 'D', name: 'Удар ногою', color: '#f5ae60', icon: 'm7 4 6 3-2 7 7 1 2 3-1 2-12-2-2-3zM6 17l-2 3' },
  { key: 'J', name: 'Кидок капелюха', color: '#f4d184', icon: 'M2 14 12 5l10 9ZM2 14c2 6 18 6 20 0M12 5l-4 9m4-9 4 9' },
  { key: 'K', name: 'Блок справа', color: '#beabfc', icon: 'm12 3 8 3v6c0 4-4 7-8 9V3ZM8 7 4 9v3c0 3 2 5 4 6' },
];

export const ROOMS = [
  {
    name: 'Храм попелу',
    start: 0,
    rows: [
      ' . S . D . J . A', ' . K . S . D . J',
      ' . S . K . A . D', ' . J . S . K . .',
      ' S . D . A . J .', ' K . S . D . S .',
    ],
  },
  {
    name: 'Коридор ліхтарів',
    start: 26,
    rows: [
      ' S . D J . A . K', ' . S . J D . K .',
      ' A . S . D J . S', ' . K A . S . D .',
      ' J . S D . K . A', ' S . J . K A . .',
    ],
  },
  {
    name: 'Червона брама',
    start: 52,
    rows: [
      ' K A . S J . D .', ' S . D . A K . J',
      ' D S . A . J K .', ' A . D J . S . K',
      ' J D . S K . A .', ' S D J . A K . S',
    ],
  },
];

export const DURATION = 80 * BEAT;
export const APPROACH = 4 * BEAT;
export const HIT_WINDOW = .18;
export const PERFECT_WINDOW = .075;

export function makeChart() {
  return ROOMS.flatMap((room, roomIndex) => room.rows.join(' ').trim().split(/\s+/).flatMap((key, index) => {
    const action = ACTIONS.findIndex(item => item.key === key);
    return action < 0 ? [] : [{ time: (room.start + 2 + index / 2) * BEAT, action, room: roomIndex, resolved: false }];
  }));
}

export function targetAt(chart, time) {
  return chart.find(note => !note.resolved && Math.abs(note.time - time) <= HIT_WINDOW);
}
