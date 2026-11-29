var assert = require('node:assert/strict');
var test = require('node:test');
var invoice = require('../lib/invoice');

function makeOrder(id, coupon, items, expected) {
  return {
    id: id,
    date: '15/03/2022',
    customer: 'Test Customer',
    paymentMode: 'cash',
    status: 'completed',
    coupon: coupon,
    items: items,
    subtotal: expected.subtotal,
    discount: expected.discount,
    tax: expected.tax,
    total: expected.total
  };
}

function assertInvoiceMatchesOrder(order, expectedRates, expectedLineTaxes) {
  var figures = invoice.computeInvoiceFigures(order);

  assert.equal(figures.subtotal, order.subtotal);
  assert.equal(figures.discount, order.discount);
  assert.equal(figures.tax, order.tax);
  assert.equal(figures.total, order.total);
  assert.deepEqual(figures.rows.map(function (row) { return row.gstPercent; }), expectedRates);
  assert.deepEqual(figures.rows.map(function (row) { return row.lineTax; }), expectedLineTaxes);
}

test('invoice uses HSN GST and the billed SAVE10 discount for order 1002', function () {
  var order = makeOrder(1002, 'SAVE10', [
    { id: 1, sku: 'GRN-001', name: 'Rice', hsn: '1006', price: 640, qty: 1 },
    { id: 4, sku: 'OIL-001', name: 'Sunflower oil', hsn: '1512', price: 190, qty: 2 }
  ], { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9 });

  assertInvoiceMatchesOrder(order, [5, 5], [28.8, 17.1]);
});

test('invoice applies the SAVE10 maximum discount for order 1004', function () {
  var order = makeOrder(1004, 'SAVE10', [
    { id: 5, sku: 'OIL-002', name: 'Groundnut oil', hsn: '1508', price: 1120, qty: 2 }
  ], { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 });

  assertInvoiceMatchesOrder(order, [5], [104.5]);
});

test('invoice applies mixed HSN rates for order 1001', function () {
  var order = makeOrder(1001, '', [
    { id: 8, sku: 'BEV-001', name: 'Tea', hsn: '0902', price: 140, qty: 2 },
    { id: 2, sku: 'GRN-002', name: 'Toor dal', hsn: '0713', price: 165, qty: 2 }
  ], { subtotal: 610, discount: 0, tax: 66.9, total: 676.9 });

  assertInvoiceMatchesOrder(order, [18, 5], [50.4, 16.5]);
});

test('invoice uses both 12% and 5% HSN rates for order 1007', function () {
  var order = makeOrder(1007, '', [
    { id: 6, sku: 'DRY-001', name: 'Ghee', hsn: '0405', price: 450, qty: 2 },
    { id: 4, sku: 'OIL-001', name: 'Sunflower oil', hsn: '1512', price: 190, qty: 2 }
  ], { subtotal: 1280, discount: 0, tax: 127, total: 1407 });

  assertInvoiceMatchesOrder(order, [12, 5], [108, 19]);
});

test('invoice preserves a stored numeric GST rate when no HSN slab applies', function () {
  var order = makeOrder(1009, '', [
    { id: 99, sku: 'CUSTOM-001', name: 'Custom-rated item', hsn: '9999', gstRate: 7.5, price: 100, qty: 1 }
  ], { subtotal: 100, discount: 0, tax: 7.5, total: 107.5 });

  assertInvoiceMatchesOrder(order, [8], [7.5]);
});
