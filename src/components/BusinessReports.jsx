import { useEffect, useState } from 'react';
import { auth } from '../lib/firebase';
import { useApp } from '../context/AppContext';
import { addExpense, listAllOrders, listExpenses, listPosSales, money } from '../services/data';

function showError(error) {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

export default function BusinessReports() {
  const { profile } = useApp();
  const [orders, setOrders] = useState([]);
  const [posSales, setPosSales] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [form, setForm] = useState({ title: '', amount: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isDirector = profile?.role === 'director';

  async function refresh() {
    const [orderRecords, posSaleRecords, expenseRecords] = await Promise.all([
      listAllOrders(),
      listPosSales(),
      isDirector ? listExpenses() : Promise.resolve([])
    ]);
    setOrders(orderRecords);
    setPosSales(posSaleRecords);
    setExpenses(expenseRecords);
  }

  useEffect(() => {
    refresh().catch((cause) => setError(showError(cause)));
  }, []);

  const businessOrders = orders.filter((order) => order.isTestData !== true);
  const businessPosSales = posSales.filter((sale) => sale.isTestData !== true);
  const businessExpenses = expenses.filter((expense) => expense.isTestData !== true);
  const deliveredOrders = businessOrders.filter((order) => order.status === 'delivered');
  const deliveredSales = deliveredOrders
    .reduce((sum, order) => sum + Number(order.total || 0), 0);
  const recordedPosSales = businessPosSales.reduce((sum, sale) => sum + Number(sale.total || 0), 0);
  const totalExpenses = businessExpenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
  const costsAvailable = deliveredOrders.every((order) => Number.isSafeInteger(order.unitCostPerKg)
    && order.unitCostPerKg >= 0
    && Number.isSafeInteger(order.unitCostPerKg * Number(order.quantityKg)))
    && businessPosSales.every((sale) => Number.isSafeInteger(sale.unitCostPerKg)
      && sale.unitCostPerKg >= 0
      && Number.isSafeInteger(sale.unitCostPerKg * Number(sale.quantityKg)));
  const costOfGoods = costsAvailable
    ? [...deliveredOrders, ...businessPosSales].reduce((sum, sale) => sum + sale.unitCostPerKg * Number(sale.quantityKg), 0)
    : null;
  const profitInputsAreSafe = costOfGoods !== null
    && Number.isSafeInteger(deliveredSales)
    && Number.isSafeInteger(costOfGoods)
    && Number.isSafeInteger(totalExpenses);
  const profitValue = deliveredSales - costOfGoods - totalExpenses;
  const estimatedProfit = profitInputsAreSafe && Number.isSafeInteger(profitValue) ? profitValue : null;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await addExpense({
        title: form.title,
        amount: Number(form.amount),
        createdBy: auth.currentUser.uid
      });
      setForm({ title: '', amount: '' });
      await refresh();
    } catch (cause) {
      setError(showError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Sales reports / Ripoti za mauzo</h1>
      <p className="muted">Cumulative report. Revenue includes delivered orders only; records labeled TEST DATA are excluded.</p>
      <div className="stats">
        <div className="stat-card"><small>Delivered sales / Mauzo yaliyowasilishwa</small><b>{money(deliveredSales)}</b></div>
        <div className="stat-card"><small>Delivered orders / Oda zilizowasilishwa</small><b>{deliveredOrders.length}</b></div>
        <div className="stat-card"><small>POS sales recorded / Mauzo ya POS yaliyorekodiwa</small><b>{money(recordedPosSales)}</b></div>
        {isDirector && <div className="stat-card"><small>Recorded expenses / Matumizi yaliyorekodiwa</small><b>{money(totalExpenses)}</b></div>}
        {isDirector && estimatedProfit !== null && <div className="stat-card"><small>Estimated profit / Faida ya makadirio</small><b>{money(estimatedProfit)}</b></div>}
      </div>
      {isDirector && (
        <>
          <div className="panel">
            <h2>Record an expense / Rekodi matumizi</h2>
            <form className="form-grid" onSubmit={submit}>
              <label>
                Description / Maelezo
                <input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
              </label>
              <label>
                Amount (TZS) / Kiasi
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                />
              </label>
              <div><button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save expense / Hifadhi'}</button></div>
            </form>
          </div>
          <div className="panel">
            <h2>Expense history / Historia ya matumizi</h2>
            {businessExpenses.map((expense) => (
              <p key={expense.id}>{expense.title} — {money(expense.amount)}</p>
            ))}
            {!businessExpenses.length && <p className="muted">No business expenses recorded.</p>}
          </div>
          <p className="muted">
            {estimatedProfit === null
              ? 'Profit is unavailable because one or more delivered orders do not have a recorded purchase cost.'
              : 'Estimate = delivered sales − order cost-of-goods − recorded expenses. This is not a certified accounting report.'}
          </p>
        </>
      )}
      {error && <p className="error">{error}</p>}
    </>
  );
}
