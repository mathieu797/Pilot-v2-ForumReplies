import { DEFAULT_SKIN, SKINS } from './skins.js';

const KEY = 'neondrift.profile';

function fresh() {
  return { coins: 0, owned: [DEFAULT_SKIN], skin: DEFAULT_SKIN };
}

export function loadProfile() {
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (err) {
    raw = null;
  }
  if (!raw || typeof raw !== 'object') return fresh();

  const owned = Array.isArray(raw.owned) ? raw.owned.filter((id) => SKINS.some((s) => s.id === id)) : [];
  if (!owned.includes(DEFAULT_SKIN)) owned.unshift(DEFAULT_SKIN);

  return {
    coins: Math.max(0, Math.floor(Number(raw.coins) || 0)),
    owned,
    skin: SKINS.some((s) => s.id === raw.skin) && owned.includes(raw.skin) ? raw.skin : DEFAULT_SKIN,
  };
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch (err) {
    /* stockage indisponible : la partie reste jouable sans sauvegarde */
  }
}
