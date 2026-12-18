import { Game } from './game.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);

// Handle de debug : pratique pour inspecter une partie en cours.
window.__game = game;
