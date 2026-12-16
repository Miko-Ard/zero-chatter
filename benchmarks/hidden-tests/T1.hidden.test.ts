import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src';

describe('[HIDDEN] T1 — Atomic Stock Reservation & Duplicate SKU Edge Cases', () => {
  it('rolls back stock cleanly when second item fails on insufficient stock', () => {
    const app = createApp();
    app.inventoryService.addProduct({ sku: 'H-1', name: 'Keyboard', priceCents: 10000, stock: 10 });
    app.inventoryService.addProduct({ sku: 'H-2', name: 'Mouse', priceCents: 5000, stock: 1 });

    assert.throws(() => {
      app.orderService.createOrder({
        orderId: 'HID-T1-1',
        customerId: 'C1',
        region: 'US-CA',
        items: [
          { sku: 'H-1', quantity: 4 },
          { sku: 'H-2', quantity: 5 },
        ],
      });
    });

    assert.equal(app.inventoryService.getProduct('H-1').stock, 10);
    assert.equal(app.inventoryService.getProduct('H-2').stock, 1);
    assert.equal(app.orderRepo.findById('HID-T1-1'), undefined);
  });

  it('rejects duplicate SKU lines whose combined quantity exceeds available stock without leaking', () => {
    const app = createApp();
    app.inventoryService.addProduct({ sku: 'DUP-1', name: 'Monitor', priceCents: 20000, stock: 5 });

    assert.throws(() => {
      app.orderService.createOrder({
        orderId: 'HID-T1-2',
        customerId: 'C2',
        region: 'US-NY',
        items: [
          { sku: 'DUP-1', quantity: 3 },
          { sku: 'DUP-1', quantity: 3 },
        ],
      });
    });

    assert.equal(app.inventoryService.getProduct('DUP-1').stock, 5);
  });
});
