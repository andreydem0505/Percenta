import { useMemo, useState } from 'react';
import { matchesOfferSearch, type Offer, sortOffers } from '../model/offers';

export function useOfferFilters(offers: readonly Offer[]) {
  const [search, setSearch] = useState('');
  const visible = useMemo(
    () => sortOffers(offers.filter((offer) => matchesOfferSearch(offer, search))),
    [offers, search],
  );
  return { search, setSearch, visible };
}
