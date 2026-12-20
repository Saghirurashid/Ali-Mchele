import { useEffect, useState } from 'react';
import { auth } from '../lib/firebase';
import {
  adjustInventory,
  listAuditLogs,
  listInventoryMovements,
  listProducts,
  listUsers,
  updateUserRole
} from '../services/data';

function showError(error) {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

export function InventoryManagement() {
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [form, setForm] = useState({ productId: '', direction: 'in', quantityKg: 1, reason: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh() {
    const [nextProducts, nextMovements] = await Promise.all([listProducts(), listInventoryMovements()]);
    setProducts(nextProducts);
    setMovements(nextMovements);
    setForm((current) => ({
      ...current,
      productId: current.productId || nextProducts[0]?.id || ''
    }));
  }

  useEffect(() => {
    refresh().catch((cause) => setError(showError(cause)));
  }, []);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await adjustInventory({
        ...form,
        actorUid: auth.currentUser.uid
      });
      setForm((current) => ({ ...current, reason: '' }));
      await refresh();
    } catch (cause) {
      setError(showError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="panel">
        <h1>Stock movement / Mabadiliko ya stock</h1>
        <form className="form-grid" onSubmit={submit}>
          <label>
            Product / Bidhaa
            <select required value={form.productId} onChange={(event) => setForm({ ...form, productId: event.target.value })}>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name?.sw || product.name?.en || product.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Movement / Aina ya mabadiliko
            <select value={form.direction} onChange={(event) => setForm({ ...form, direction: event.target.value })}>
              <option value="in">Stock in / Ingiza stock</option>
              <option value="out">Stock out / Toa stock</option>
            </select>
          </label>
          <label>
            Quantity (kg) / Kiasi
            <input
              type="number"
              min="1"
              step="1"
              required
              value={form.quantityKg}
              onChange={(event) => setForm({ ...form, quantityKg: event.target.value })}
            />
          </label>
          <label>
            Reason / Sababu
            <input
              required
              value={form.reason}
              onChange={(event) => setForm({ ...form, reason: event.target.value })}
            />
          </label>
          <div className="span2">
            <button className="btn primary" disabled={busy || products.length === 0}>
              {busy ? 'Saving…' : 'Save movement / Hifadhi'}
            </button>
          </div>
        </form>
        {error && <p className="error">{error}</p>}
      </div>
      <div className="panel">
        <h2>Movement history / Historia ya stock</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Product / Bidhaa</th><th>Type / Aina</th><th>Quantity</th><th>Reason / Sababu</th><th>Order</th></tr>
            </thead>
            <tbody>
              {movements.map((movement) => (
                <tr key={movement.id}>
                  <td>{movement.productName?.sw || movement.productName?.en || movement.productName}</td>
                  <td>{movement.direction === 'in' ? 'Stock in' : 'Stock out'}</td>
                  <td>{movement.quantityKg} kg</td>
                  <td>{movement.reason}</td>
                  <td>{movement.orderId || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!movements.length && <p className="muted">No stock movements recorded yet.</p>}
        </div>
      </div>
    </>
  );
}

export function TeamManagement() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState({});
  const [error, setError] = useState('');
  const [busyUid, setBusyUid] = useState('');

  async function refresh() {
    const records = await listUsers();
    setUsers(records);
    setRoles(Object.fromEntries(records.map((user) => [user.id, user.role || 'customer'])));
  }

  useEffect(() => {
    refresh().catch((cause) => setError(showError(cause)));
  }, []);

  async function saveRole(uid) {
    setBusyUid(uid);
    setError('');
    try {
      await updateUserRole(uid, roles[uid], auth.currentUser.uid);
      await refresh();
    } catch (cause) {
      setError(showError(cause));
    } finally {
      setBusyUid('');
    }
  }

  return (
    <div className="panel">
      <h1>Team access / Ruhusa za watumiaji</h1>
      <p className="muted">Only a Director can promote or demote users. Customer registration never grants staff access.</p>
      {error && <p className="error">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name / Jina</th><th>Email</th><th>Current role / Nafasi</th><th>Action / Kitendo</th></tr></thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.name || '—'}</td>
                <td>{user.email || '—'}</td>
                <td>
                  <select
                    value={roles[user.id] || 'customer'}
                    disabled={user.id === auth.currentUser?.uid || busyUid === user.id}
                    onChange={(event) => setRoles({ ...roles, [user.id]: event.target.value })}
                  >
                    <option value="customer">Customer</option>
                    <option value="seller">Seller</option>
                    <option value="manager">Manager</option>
                    <option value="director">Director</option>
                  </select>
                </td>
                <td>
                  <button
                    className="btn small primary"
                    disabled={user.id === auth.currentUser?.uid || busyUid === user.id || roles[user.id] === user.role}
                    onClick={() => saveRole(user.id)}
                  >
                    Save role
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!users.length && <p className="muted">No registered users found.</p>}
      </div>
    </div>
  );
}

export function AuditLog() {
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    listAuditLogs().then(setEntries).catch((cause) => setError(showError(cause)));
  }, []);

  return (
    <div className="panel">
      <h1>Audit log / Kumbukumbu za shughuli</h1>
      {error && <p className="error">{error}</p>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Time</th><th>Actor UID</th><th>Action</th><th>Record</th></tr></thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id}>
                <td>{entry.createdAt?.toDate?.().toLocaleString() || '—'}</td>
                <td>{entry.actorUid || '—'}</td>
                <td>{entry.action}</td>
                <td>{entry.targetId || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!entries.length && <p className="muted">No audit entries recorded yet.</p>}
      </div>
    </div>
  );
}
