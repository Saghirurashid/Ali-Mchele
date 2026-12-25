// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';

const serviceMocks = vi.hoisted(() => ({
  addExpense: vi.fn(),
  listAllOrders: vi.fn(),
  listExpenses: vi.fn(),
  listPosSales: vi.fn(),
  money: (amount) => `TZS ${amount}`
}));

vi.mock('../src/context/AppContext', () => ({
  useApp: () => ({ profile: { role: 'director' } })
}));

vi.mock('../src/lib/firebase', () => ({
  auth: { currentUser: { uid: 'test-director' } }
}));

vi.mock('../src/services/data', () => serviceMocks);

import BusinessReports from '../src/components/BusinessReports';

describe('Business reports', () => {
  beforeEach(() => {
    serviceMocks.addExpense.mockReset();
    serviceMocks.listAllOrders.mockResolvedValue([
      { id: 'business-order', status: 'delivered', total: 20000, unitCostPerKg: 1000, quantityKg: 10 },
      { id: 'demo-order', status: 'delivered', total: 5000, isTestData: true, unitCostPerKg: 1000, quantityKg: 5 }
    ]);
    serviceMocks.listPosSales.mockResolvedValue([
      { id: 'demo-pos', total: 4000, isTestData: true, unitCostPerKg: 1000, quantityKg: 4 }
    ]);
    serviceMocks.listExpenses.mockResolvedValue([
      { id: 'demo-expense', amount: 1000, isTestData: true }
    ]);
  });

  it('excludes TEST DATA from delivered order counts and financial totals', async () => {
    render(<BusinessReports />);

    await waitFor(() => {
      expect(screen.getByText('Delivered orders / Oda zilizowasilishwa').nextElementSibling.textContent).toBe('1');
      expect(screen.getByText('Delivered sales / Mauzo yaliyowasilishwa').nextElementSibling.textContent).toBe('TZS 20000');
      expect(screen.getByText('POS sales recorded / Mauzo ya POS yaliyorekodiwa').nextElementSibling.textContent).toBe('TZS 0');
      expect(screen.getByText('Recorded expenses / Matumizi yaliyorekodiwa').nextElementSibling.textContent).toBe('TZS 0');
    });
  });
});
