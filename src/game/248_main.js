// src/main.ts
var info = await window.roundPromise;
if (info) await session(info);
else {
  const game = new Game();
  if (new URLSearchParams(location.search).has("inspect")) {
    window.pitwall = game;
    game.event = event;
  }
  await game.start();
}

}catch(err){ if(!window.boot.failed){console.error(err);window.boot.fail(err)} }
