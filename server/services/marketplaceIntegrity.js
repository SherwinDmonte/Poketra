const MIN_LISTING_PRICE = 10;
const MAX_LISTING_PRICE = 99999;

function parseListingPrice(value) {
  const price = typeof value === 'number' ? value : Number(value);

  if (
    !Number.isSafeInteger(price) ||
    price < MIN_LISTING_PRICE ||
    price > MAX_LISTING_PRICE
  ) {
    return null;
  }

  return price;
}

function activeListingReservationFilter(listingId, buyerId) {
  return {
    _id: listingId,
    active: true,
    seller: { $ne: buyerId },
  };
}

function buyerDebitFilter(buyerId, price) {
  return {
    _id: buyerId,
    coins: { $gte: price },
  };
}

function ownedListedPokemonFilter(pokemonId, sellerId) {
  return {
    _id: pokemonId,
    owner: sellerId,
    listedForSale: true,
    activeBattle: null,
  };
}

function isDuplicateKeyError(error) {
  return error?.code === 11000;
}

module.exports = {
  MIN_LISTING_PRICE,
  MAX_LISTING_PRICE,
  parseListingPrice,
  activeListingReservationFilter,
  buyerDebitFilter,
  ownedListedPokemonFilter,
  isDuplicateKeyError,
};
