// Three-way merge of the workspace: `base` is the server copy this device last
// had, `local` is what the device has now, `remote` is the server copy now.
const LISTS = ['parties', 'ledgerEntries', 'products', 'orders', 'stockMovements', 'activities', 'weeklyCheques'];
// Running totals: apply this device's change on top of the server's number.
const COUNTERS = { products: ['stock'] };

export const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const num = (v) => Number(v) || 0;

const mergeFields = (base = {}, local = {}, remote = {}, counters = []) => {
  const out = { ...remote };
  for (const key of new Set([...Object.keys(base), ...Object.keys(local)])) {
    if (same(local[key], base[key])) continue;
    if (counters.includes(key)) out[key] = num(remote[key]) + num(local[key]) - num(base[key]);
    else if (key in local) out[key] = local[key];
    else delete out[key];
  }
  return out;
};

const mergeList = (name, base = [], local = [], remote = []) => {
  const baseById = new Map(base.map((x) => [x.id, x]));
  const localById = new Map(local.map((x) => [x.id, x]));
  const remoteIds = new Set(remote.map((x) => x.id));
  const kept = [];
  for (const r of remote) {
    const b = baseById.get(r.id);
    const l = localById.get(r.id);
    if (b && !l) continue; // deleted on this device
    kept.push(l && b && !same(l, b) ? mergeFields(b, l, r, COUNTERS[name]) : r);
  }
  const added = local.filter((x) => !baseById.has(x.id) && !remoteIds.has(x.id));
  return name === 'activities' ? [...added, ...kept] : [...kept, ...added];
};

export const mergeWorkspace = (base, local, remote) => {
  // Equal to remote: our save arrived but its reply was lost.
  if (same(local, base) || same(local, remote)) return remote;
  const b = base || {};
  const out = mergeFields(b, local, remote);
  for (const name of LISTS) out[name] = mergeList(name, b[name], local[name], remote[name]);
  out.whatsappSettings = mergeFields(b.whatsappSettings, local.whatsappSettings, remote.whatsappSettings);
  // Two devices can edit or delete the same entry. The balance must move by what
  // actually changed in the ledger, so derive it from the merged entries.
  const totals = (entries = []) => {
    const t = new Map();
    for (const e of entries) t.set(e.partyId, (t.get(e.partyId) || 0) + (e.type === 'plus' ? 1 : -1) * num(e.amount));
    return t;
  };
  const before = totals(remote.ledgerEntries);
  const after = totals(out.ledgerEntries);
  const remoteParty = new Map((remote.parties || []).map((p) => [p.id, p]));
  out.parties = out.parties.map((p) => {
    const r = remoteParty.get(p.id);
    if (!r) return p;
    const balance = num(r.balance) + (after.get(p.id) || 0) - (before.get(p.id) || 0);
    return balance === num(p.balance) ? p : { ...p, balance };
  });
  return out;
};

// Entries on this device that the server does not have. Used once, for devices
// that ran the older app version, which kept no record of what was saved.
export const missingEntries = (local, remote) => {
  const ids = new Set((remote?.ledgerEntries || []).map((e) => e.id));
  return (local?.ledgerEntries || []).filter((e) => !ids.has(e.id));
};

export const addMissing = (data, local) => {
  const entries = missingEntries(local, data);
  const partyIds = new Set(data.parties.map((p) => p.id));
  const needed = new Set(entries.map((e) => e.partyId));
  const parties = [...data.parties, ...(local.parties || []).filter((p) => needed.has(p.id) && !partyIds.has(p.id)).map((p) => ({ ...p, balance: 0 }))];
  const addList = (name, wanted) => {
    const have = new Set((data[name] || []).map((x) => x.id));
    return [...(data[name] || []), ...(local[name] || []).filter((x) => wanted(x) && !have.has(x.id))];
  };
  const series = new Set(entries.map((e) => e.sourceChequeSeriesId).filter(Boolean));
  const orders = new Set(entries.map((e) => e.sourceOrderId).filter(Boolean));
  return {
    ...data,
    ledgerEntries: [...data.ledgerEntries, ...entries],
    weeklyCheques: addList('weeklyCheques', (c) => series.has(c.seriesId)),
    orders: addList('orders', (o) => orders.has(o.id)),
    parties: parties.map((p) => {
      const delta = entries.filter((e) => e.partyId === p.id).reduce((s, e) => s + (e.type === 'plus' ? 1 : -1) * num(e.amount), 0);
      return delta ? { ...p, balance: num(p.balance) + delta } : p;
    })
  };
};
