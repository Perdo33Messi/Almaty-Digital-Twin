'use strict';
// Keyboard digits, thumbnail order and URL fragments use the same destination names.
const sceneLinks = Object.freeze({
  city: 0,
  square: 1,
  cathedral: 2,
  'kok-tobe': 3,
  river: 10,
  lake: 4,
  peaks: 8,
  trail: 5,
});
const sceneIds = Object.values(sceneLinks);
function openLinkedScene(event) {
  const key = location.hash.slice(1).toLowerCase() || 'city';
  if (key === 'walk') {
    if (!walk.active) startWalking();
    return;
  }
  if (!Object.hasOwn(sceneLinks, key)) return;
  const id = sceneLinks[key];
  if (event || id === 5) {
    go(id);
    return;
  }
  // Start directly at the shared destination, avoiding a flight through every intermediate tile.
  choose(id);
  Object.assign(eye, places[id], { yaw: 0 });
  Object.assign(target, eye);
  cameraPose();
}
start();
