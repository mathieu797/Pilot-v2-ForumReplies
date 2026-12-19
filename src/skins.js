export const SKINS = [
  {
    id: 'spectre',
    name: 'Spectre',
    price: 0,
    hull: '#0b2a33',
    glow: '#7ff3ff',
    cockpit: '#bff8ff',
    trail: '140,245,255',
  },
  {
    id: 'nebuleuse',
    name: 'Nébuleuse',
    price: 150,
    hull: '#241443',
    glow: '#b58cff',
    cockpit: '#e8dcff',
    trail: '185,140,255',
  },
  {
    id: 'solaris',
    name: 'Solaris',
    price: 300,
    hull: '#3a2a05',
    glow: '#ffc93c',
    cockpit: '#fff3c4',
    trail: '255,201,60',
  },
  {
    id: 'vipere',
    name: 'Vipère',
    price: 550,
    hull: '#06281c',
    glow: '#4dffa8',
    cockpit: '#d6ffe9',
    trail: '77,255,168',
  },
  {
    id: 'cendres',
    name: 'Cendres',
    price: 800,
    hull: '#3a0d0d',
    glow: '#ff6b3d',
    cockpit: '#ffd7c2',
    trail: '255,107,61',
  },
];

export const DEFAULT_SKIN = 'spectre';

export function getSkin(id) {
  return SKINS.find((s) => s.id === id) || SKINS[0];
}
