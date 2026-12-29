// Application entry point. Keep setup separate from future game systems.
const Game = (() => {
  const elements = {};

  function initialize() {
    elements.canvas = document.getElementById("game-canvas");
  }

  return { initialize };
})();

Game.initialize();
