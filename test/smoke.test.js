import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { io as connect } from 'socket.io-client';

process.env.PORT = '0';

let server;
let io;
let baseUrl;
const clients = [];

function client() {
  const socket = connect(baseUrl, { transports: ['websocket'], forceNew: true });
  clients.push(socket);
  return socket;
}

// Resolves with the first argument of the next `event`, or rejects after `ms`.
function next(socket, event, ms = 2000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`timed out waiting for "${event}"`)),
      ms
    );
    socket.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

before(async () => {
  const mod = await import('../src/server/app.js');
  server = mod.default;
  io = mod.io;
  if (!server.listening) await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  for (const socket of clients) socket.disconnect();
  await io.close();
});

for (const path of ['/', '/controller', '/socket.io/socket.io.js']) {
  test(`GET ${path} responds 200`, async () => {
    const res = await fetch(baseUrl + path);
    assert.equal(res.status, 200);
    await res.arrayBuffer();
  });
}

test('view and controller round-trip through a game room', async () => {
  const view = client();
  const controller = client();
  await Promise.all([once(view, 'connect'), once(controller, 'connect')]);

  const gameRoom = '4242';

  const created = next(view, 'success-create');
  view.emit('create-game', { gameRoom, viewId: view.id });
  assert.deepEqual(await created, { gameRoom, viewId: view.id });

  const joined = next(controller, 'success-join');
  const playerJoined = next(view, 'player-joined');
  controller.emit('new-player', { gameRoom });
  assert.equal(await joined, 0);
  assert.equal(await playerJoined, 1);

  const update = next(view, 'game-update');
  const input = { player: 0, action: 'jump' };
  controller.emit('game-update', input);
  assert.deepEqual(await update, input);
});

test('joining an unknown room is rejected', async () => {
  const controller = client();
  await once(controller, 'connect');

  const invalid = next(controller, 'invalid-room');
  controller.emit('new-player', { gameRoom: 'does-not-exist' });
  await invalid;
});
