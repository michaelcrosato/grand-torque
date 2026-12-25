// src/main.ts
var info = await window.roundPromise;
if (info) await session(info);
else {
  const game = new Game();
  if (new URLSearchParams(location.search).has("inspect")) {
    window.pitwall = game;
    // Not as `event`: that is where the race tells the game what happens.
    game.makeEvent = event;
  }
  await game.start();
}

}catch(err){ if(!window.boot.failed){console.error(err);window.boot.fail(err)} }
