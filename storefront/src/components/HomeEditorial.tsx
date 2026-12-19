import { AirVent, ChevronRight, LayoutGrid, MessageCircle, Smartphone, Tv } from 'lucide-react';
import { CategoryIcon, categoryOrder } from './HomeCategoryIcon';
import type { Route } from '../integration/controller';
import type { Product } from '../data/contracts';
import { categoryCards } from '../data/editorial';
import { productMatchesSearch } from '../data/product-search';
import { DeferredImage } from './DeferredImage';
import { navigateHomeLink } from './HomeCampaigns';

type Navigate = (kind: Route, value?: string) => void;
export function HomeCategories({ catalog, mobile, route, menu }: {
  catalog: readonly Product[]; mobile: boolean; route?: Navigate; menu?: () => void;
}) {
  const cards = categoryCards(catalog).sort((a, b) => categoryOrder(a.name) - categoryOrder(b.name));
  const name = route ? mobile ? 'mobile-category' : 'desktop-category' : 'opening-mobile-nav opening-desktop-nav';
  return <nav className={'quick-cats ' + name} aria-label="Compra por categoría">
    {cards.slice(0, 7).map(({ name, label }) => {
      return <a key={name} href={'/catalogo?categoria=' + encodeURIComponent(name)}
        onClick={e => navigateHomeLink(e, route, 'category', name)}>
        <span><CategoryIcon name={name} size={26} /></span>{label}
      </a>;
    })}
    {cards.length && menu ? <button type="button" onClick={menu} aria-label="Ver más categorías">
      <span><LayoutGrid size={26} strokeWidth={1.85} /></span>Ver más
    </button> : <a href="/catalogo"><span><LayoutGrid size={26} strokeWidth={1.85} /></span>Catálogo</a>}
  </nav>;
}

const shortcuts = [
  { category: 'Celulares', query: 'iPhone', title: 'iPhones por presupuesto', subtitle: 'Del menor al mayor precio', href: '/catalogo?categoria=Celulares&q=iPhone&orden=precio-asc', icon: Smartphone },
  { category: 'Televisores', query: '', title: 'TV por tamaño', subtitle: 'Encuentra las pulgadas ideales', href: '/catalogo?categoria=Televisores', icon: Tv },
  { category: 'Aires', query: '', title: 'Aires por BTU', subtitle: 'Elige la capacidad que necesitas', href: '/catalogo?categoria=Aires', icon: AirVent },
] as const;
export function EditorialPromos({ catalog }: { catalog: readonly Product[] }) {
  const links = shortcuts.filter(({ category, query }) =>
    catalog.some(p => p.cat === category && (!query || productMatchesSearch(p, query))),
  );
  if (!links.length) return null;
  return <nav className="home-shop-shortcuts" aria-label="Compra por lo que necesitas">
    {links.map(({title, subtitle, href, icon: Icon}) => (
      <a key={href} href={href}>
        <span className="shortcut-icon"><Icon size={23} /></span>
        <span className="shortcut-copy"><strong>{title}</strong><small>{subtitle}</small></span>
        <ChevronRight size={18} />
      </a>
    ))}
  </nav>;
}
export function EditorialDelivery({route}:{route:Navigate}){return <div className="shipping-banner"><div className="shipping-copy"><span>ENTREGAS S-MART LIVING</span><h2>Entrega gratis en Santo Domingo</h2><p>De nuestra tienda a tu puerta.</p><small>Fuera de Santo Domingo, te cotizamos el envío por WhatsApp. También puedes pasar a retirar.</small><button className="actionsecondary editorial-delivery-cta" type="button" onClick={()=>route('category','Todos')}>Explorar productos <ChevronRight size={18} /></button></div><DeferredImage className="shipping-fleet" src="/editorial/fleet.jpg" width={1350} height={550} alt="Vehículo de entregas S-mart Living, imagen conceptual"/></div>}
const groups=[
 {title:'Nuestra empresa',items:['Sobre nosotros','Contáctanos','Nuestra tienda']},
 {title:'Servicios',items:['Envíos y entregas','Retiro en tienda','Garantías']},
 {title:'Centro de ayuda',items:['Servicio al cliente','Preguntas frecuentes','Seguimiento de pedidos']},
 {title:'Información legal',items:['Términos y condiciones','Política de privacidad','Cambios y devoluciones']},
];
const information:Record<string,string>={
 'Sobre nosotros':'S-mart Living — tecnología y hogar en Santo Domingo, República Dominicana.',
 'Contáctanos':'Escríbenos por WhatsApp al 809-910-1481 o envía tu solicitud desde el carrito.',
 'Envíos y entregas':'Entrega gratis en todo Santo Domingo. Fuera de la ciudad, cotizamos por WhatsApp y confirmamos si podemos usar un courier nacional. También puedes coordinar un retiro.',
 'Retiro en tienda':'Consulta disponibilidad y condiciones de retiro al confirmar tu pedido.',
 'Garantías':'Consulta la garantía indicada en la ficha del producto y las condiciones al confirmar.',
 'Servicio al cliente':'Usa la referencia de tu pedido al comunicarte con nuestro equipo.',
 'Preguntas frecuentes':'Solicitar un pedido no genera un cobro. El equipo confirma disponibilidad, entrega y pago por transferencia bancaria o en efectivo contra entrega.',
 'Seguimiento de pedidos':'Conserva la referencia que recibes al enviar tu pedido. El seguimiento mediante cuenta de cliente aún no está disponible.',
 'Términos y condiciones':'La solicitud queda pendiente de confirmación. Consulta las condiciones comerciales antes de realizar el pago.',
 'Política de privacidad':'Los datos de contacto y entrega solicitados en el checkout se utilizan para gestionar el pedido. La política completa está pendiente de publicación.',
 'Cambios y devoluciones':'Consulta las condiciones aplicables al producto antes de confirmar la compra.',
};

export function EditorialFooter({ route, mobile }: { route: Navigate; mobile: boolean }) {
  return <footer className="home-footer">
    <div className="astra-wrap">
      <div className="home-contact">
        <img src="/brand/official-v1-header-transparent.png" width={142} height={63} alt="S-Mart Living" />
        <a className="footer-whatsapp" href="https://wa.me/18099101481" target="_blank" rel="noopener noreferrer"
          aria-label="WhatsApp: 809-910-1481 (abre en otra pestaña)">
          <MessageCircle size={18} /> WhatsApp 809-910-1481
        </a>
      </div>
      <div className="foot-groups">
        {groups.map(g => <details key={g.title} open={!mobile || undefined}>
          <summary>{g.title}<ChevronRight size={16} /></summary>
          {g.items.map(item => item === 'Nuestra tienda'
            ? <button key={item} type="button" onClick={() => route('category', 'Todos')}>{item} <ChevronRight size={15} /></button>
            : <details className="foot-info" key={item}>
              <summary>{item}<ChevronRight size={15} /></summary><p>{information[item]}</p>
            </details>)}
        </details>)}
      </div>
      <p>© {new Date().getFullYear()} S-Mart Living. Todos los derechos reservados.</p>
    </div>
  </footer>;
}
