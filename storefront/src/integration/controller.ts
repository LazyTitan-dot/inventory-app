export type Mode = 'desktop' | 'iphone';
export type Route =
  | 'favorite'
  | 'home'
  | 'category'
  | 'brand'
  | 'search'
  | 'catalog-search'
  | 'detail'
  | 'carrito'
  | 'favoritos'
  | 'ofertas';
export interface SessionSnapshot {
  count: number;
  favorites: string[];
}
