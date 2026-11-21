// Minimal wallet tests: run with `node --test tests/wallet.test.mjs`.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
};
function setNavigator(value) {
  Object.defineProperty(globalThis, 'navigator', { value, configurable: true, writable: true });
}
setNavigator({});

const { walletSnapshot, earnCoins, buyCart } = await import('../wallet.mjs');

test('earnCoins saves without Web Locks', async () => {
  store.clear(); setNavigator({});
  await earnCoins(7);
  assert.equal(walletSnapshot().balance, 7);
  await earnCoins(3);
  assert.equal(walletSnapshot().balance, 10);
});

test('buyCart rejects without Web Locks instead of throwing on navigator.locks', async () => {
  store.clear(); setNavigator({});
  await assert.rejects(() => buyCart(1, 15), /Web Locks unavailable/);
  assert.equal(walletSnapshot().balance, 0);
});

test('earnCoins and buyCart use the lock when Web Locks exists', async () => {
  store.clear();
  let lockCalls = 0;
  setNavigator({ locks: { request: async (name, fn) => { lockCalls++; assert.equal(name, 'frog-jumper-shop-economy'); return fn(); } } });
  await earnCoins(20);
  assert.equal(await buyCart(1, 15), true);
  assert.equal(walletSnapshot().balance, 5);
  assert.ok(walletSnapshot().owned.has(1));
  assert.equal(lockCalls, 2);
});
