import { Storefront } from '../src/components/Storefront';

// The first HTML contains only public navigation and the loading layout.
// Prices, stock and campaign dates are still read fresh by CommercialSession.
export default function Page() {
  return <Storefront />;
}
