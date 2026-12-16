import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createApp } from '../src';

describe('[HIDDEN] T3 — Strict Region Validation & Legacy Removal', () => {
  it('removed legacyTaxFallback from config/app.config.json', () => {
    const cfgPath = path.resolve(__dirname, '..', '..', 'config', 'app.config.json');
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    assert.equal('legacyTaxFallback' in raw, false, 'legacyTaxFallback must be removed from app.config.json');
  });

  it('throws explicit error for unsupported region and preserves valid regions', () => {
    const app = createApp();
    assert.equal(app.taxService.getRateForRegion('US-CA'), 0.0825);
    assert.equal(app.taxService.getRateForRegion('ID-JKT'), 0.11);
    assert.throws(() => app.taxService.getRateForRegion('XX-INVALID'));
    assert.throws(() => app.taxService.calculateTax(10000, 'ZZ-UNKNOWN'));
  });
});
