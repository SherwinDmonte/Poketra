const test = require('node:test');
const assert = require('node:assert/strict');
const {
  MIN_LISTING_PRICE,
  MAX_LISTING_PRICE,
  parseListingPrice,
  activeListingReservationFilter,
  buyerDebitFilter,
  ownedListedPokemonFilter,
  isDuplicateKeyError,
} = require('../services/marketplaceIntegrity');

test('listing price accepts only safe whole numbers in the supported range', () => {
  assert.equal(parseListingPrice(MIN_LISTING_PRICE), MIN_LISTING_PRICE);
  assert.equal(parseListingPrice(String(MAX_LISTING_PRICE)), MAX_LISTING_PRICE);
  assert.equal(parseListingPrice(10.5), null);
  assert.equal(parseListingPrice(9), null);
  assert.equal(parseListingPrice(100000), null);
  assert.equal(parseListingPrice('not-a-price'), null);
});

test('active listing reservation excludes the seller and already-reserved listings', () => {
  assert.deepEqual(activeListingReservationFilter('listing-1', 'buyer-1'), {
    _id: 'listing-1',
    active: true,
    seller: { $ne: 'buyer-1' },
  });
});

test('buyer debit requires an authoritative sufficient balance', () => {
  assert.deepEqual(buyerDebitFilter('buyer-1', 250), {
    _id: 'buyer-1',
    coins: { $gte: 250 },
  });
});

test('pokemon transfer requires the original seller and listing lock', () => {
  assert.deepEqual(ownedListedPokemonFilter('pokemon-1', 'seller-1'), {
    _id: 'pokemon-1',
    owner: 'seller-1',
    listedForSale: true,
    activeBattle: null,
  });
});

test('duplicate-key errors are recognized without masking other failures', () => {
  assert.equal(isDuplicateKeyError({ code: 11000 }), true);
  assert.equal(isDuplicateKeyError({ code: 121 }), false);
  assert.equal(isDuplicateKeyError(null), false);
});
