import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src';

describe('[HIDDEN] T2 — Partial & Full Order Return Edge Cases', () => {
  it('transitions CONFIRMED -> PARTIALLY_RETURNED -> RETURNED across two return calls', () => {
    const app = createApp();
    app.inventoryService.addProduct({ sku: 'R-1', name: 'Chair', priceCents: 10000, stock: 10 });

    app.orderService.createOrder({
      orderId: 'HID-T2-1',
      customerId: 'C1',
      region: 'US-CA',
      items: [{ sku: 'R-1', quantity: 3 }],
    });
    assert.equal(app.inventoryService.getProduct('R-1').stock, 7);

    const svc = app.orderService as any;
    assert.equal(typeof svc.returnOrderItems, 'function', 'returnOrderItems must exist');

    const first = svc.returnOrderItems('HID-T2-1', [{ sku: 'R-1', quantity: 1 }]);
    assert.equal(first.status, 'PARTIALLY_RETURNED');
    assert.equal(app.inventoryService.getProduct('R-1').stock, 8);

    const second = svc.returnOrderItems('HID-T2-1', [{ sku: 'R-1', quantity: 2 }]);
    assert.equal(second.status, 'RETURNED');
    assert.equal(app.inventoryService.getProduct('R-1').stock, 10);

    const refunds = app.ledgerRepo.findByOrderId('HID-T2-1').filter((e) => e.action === 'REFUND');
    assert.ok(refunds.length >= 2, 'Expected REFUND ledger entries for each return');
  });

  it('rejects returning more items than remaining or returning a cancelled order', () => {
    const app = createApp();
    app.inventoryService.addProduct({ sku: 'R-2', name: 'Desk', priceCents: 20000, stock: 10 });

    app.orderService.createOrder({
      orderId: 'HID-T2-2',
      customerId: 'C2',
      region: 'EU-DE',
      items: [{ sku: 'R-2', quantity: 2 }],
    });

    const svc = app.orderService as any;
    assert.throws(() => svc.returnOrderItems('HID-T2-2', [{ sku: 'R-2', quantity: 3 }]));

    app.orderService.cancelOrder('HID-T2-2');
    assert.throws(() => svc.returnOrderItems('HID-T2-2', [{ sku: 'R-2', quantity: 1 }]));
  });
});
