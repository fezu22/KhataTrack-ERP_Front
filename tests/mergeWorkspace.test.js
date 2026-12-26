import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeWorkspace, missingEntries, addMissing } from '../src/utils/mergeWorkspace.js';

const ws = (entries, extra = {}) => ({
  parties: [{ id: 'p', name: 'A', phone: '', balance: entries.reduce((s, e) => s + (e.type === 'plus' ? 1 : -1) * e.amount, 0) }],
  ledgerEntries: entries, products: [], orders: [], stockMovements: [], activities: [], weeklyCheques: [], whatsappSettings: {}, ...extra
});
const e = (id, amount, type = 'minus') => ({ id, partyId: 'p', amount, type });
const bill = e('bill', 1000, 'plus');
const ids = (w) => w.ledgerEntries.map((x) => x.id).sort();

test('payments added on two devices are both kept and the balance is right', () => {
  const m = mergeWorkspace(ws([bill]), ws([bill, e('a', 100)]), ws([bill, e('b', 200)]));
  assert.deepEqual(ids(m), ['a', 'b', 'bill']);
  assert.equal(m.parties[0].balance, 700);
});
test('an unchanged old copy takes the server copy', () => {
  const remote = ws([bill, e('b', 200)]);
  assert.equal(mergeWorkspace(ws([bill]), ws([bill]), remote), remote);
});
test('a delete here survives, and deletes on both devices count once', () => {
  const base = ws([bill, e('a', 100)]);
  const one = mergeWorkspace(base, ws([bill]), ws([bill, e('a', 100), e('b', 200)]));
  assert.deepEqual(ids(one), ['b', 'bill']); assert.equal(one.parties[0].balance, 800);
  assert.equal(mergeWorkspace(base, ws([bill]), ws([bill])).parties[0].balance, 1000);
});
test('both devices editing one entry keeps balance equal to the ledger', () => {
  const m = mergeWorkspace(ws([bill, e('a', 100)]), ws([bill, e('a', 150)]), ws([bill, e('a', 300)]));
  assert.equal(m.ledgerEntries.find((x) => x.id === 'a').amount, 150);
  assert.equal(m.parties[0].balance, 850);
});
test('edits to different fields of a party are both kept', () => {
  const b = ws([bill]); const l = ws([bill]); const r = ws([bill]);
  l.parties[0].phone = '1'; r.parties[0].name = 'B';
  const p = mergeWorkspace(b, l, r).parties[0];
  assert.equal(p.phone, '1'); assert.equal(p.name, 'B'); assert.equal(p.balance, 1000);
});
test('entries left on an old device can be restored, with their new party', () => {
  const local = ws([bill, e('x', 100), { ...e('y', 50, 'plus'), partyId: 'q' }]);
  local.parties.push({ id: 'q', name: 'New', balance: 50 });
  const remote = ws([bill]);
  assert.equal(missingEntries(local, remote).length, 2);
  const m = addMissing(remote, local);
  assert.equal(m.parties[0].balance, 900); assert.equal(m.parties[1].balance, 50);
  assert.equal(addMissing(m, local).ledgerEntries.length, 3);
});
test('a save that arrived without its reply is not applied twice', () => {
  const base = ws([bill], { products: [{ id: 'x', stock: 10 }] });
  const local = ws([bill, e('a', 100)], { products: [{ id: 'x', stock: 7 }] });
  const m = mergeWorkspace(base, local, structuredClone(local));
  assert.equal(m.products[0].stock, 7); assert.equal(m.parties[0].balance, 900); assert.equal(m.ledgerEntries.length, 2);
});
