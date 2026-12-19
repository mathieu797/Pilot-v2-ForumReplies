/* Arme propre à chaque skin : cadence, motif de tir et projectiles. */

export const WEAPONS = {
  spectre: {
    label: 'TIR SIMPLE',
    fireCd: 0.13,
    speed: 960,
    color: '#8ef7ff',
    bullet: { r: 3.5, dmg: 1, life: 2, len: 8, wid: 2.6 },
    shots: (wave) => (wave >= 4 ? [-7, 7] : [0]).map((dx) => ({ dx, a: 0 })),
  },
  nebuleuse: {
    label: 'ÉVENTAIL',
    fireCd: 0.2,
    speed: 880,
    color: '#c6a8ff',
    bullet: { r: 3, dmg: 1, life: 2, len: 9, wid: 2.4 },
    shots: () => [-0.2, 0, 0.2].map((a) => ({ dx: 0, a })),
  },
  solaris: {
    label: 'ORBE SOLAIRE',
    fireCd: 0.34,
    speed: 660,
    color: '#ffd166',
    bullet: { r: 9, dmg: 3, life: 2.2, len: 14, wid: 13 },
    shots: () => [{ dx: 0, a: 0 }],
  },
  vipere: {
    label: 'RAFALE',
    fireCd: 0.075,
    speed: 1150,
    color: '#4dffa8',
    bullet: { r: 2.2, dmg: 1, life: 1.6, len: 14, wid: 1.8 },
    shots: () => [{ dx: 0, a: 0 }],
  },
  cendres: {
    label: 'BRASIER',
    fireCd: 0.24,
    speed: 740,
    color: '#ff8a3d',
    bullet: { r: 4, dmg: 1, life: 0.8, len: 9, wid: 5 },
    shots: () => [-0.3, -0.15, 0, 0.15, 0.3].map((a) => ({ dx: 0, a })),
  },
};

export function getWeapon(id) {
  return WEAPONS[id] || WEAPONS.spectre;
}
