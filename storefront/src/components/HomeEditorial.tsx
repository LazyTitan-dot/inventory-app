import { DeferredImage } from './DeferredImage';
import * as React from 'react';
import { Icon } from './NativeCatalog';
import type { Route } from '../integration/controller';
import type { Product } from '../data/contracts';
import { productMatchesSearch } from '../data/product-search';
type Navigate=(r:Route,v?:string)=>void;
const shortcuts = [
  { category: 'Celulares', query: 'iPhone', title: 'iPhones por presupuesto', subtitle: 'Del menor al mayor precio', href: '/catalogo?categoria=Celulares&q=iPhone&orden=precio-asc', icon: 'phone' },
  { category: 'Televisores', query: '', title: 'TV por tamaño', subtitle: 'Encuentra las pulgadas ideales', href: '/catalogo?categoria=Televisores', icon: 'tv' },
  { category: 'Aires', query: '', title: 'Aires por BTU', subtitle: 'Elige la capacidad que necesitas', href: '/catalogo?categoria=Aires', icon: 'air' },
] as const;
export function UtilityBar(){return <div className="utility"><div className="utility-features"><span><Icon name="pin"/> Santo Domingo, RD</span><span><Icon name="truck"/> Entrega gratis en Santo Domingo</span><span><Icon name="card"/> Transferencia o efectivo contra entrega</span></div></div>}
export function EditorialHero({mobile,route}:{mobile:boolean;route:Navigate}){
 return <><div className={mobile?'mobile-hero-copy':'desktop-hero-copy'}><h2>Tecnología y hogar, a tu alcance.</h2><p>Encuentra lo que necesitas para tu día a día. Explora tecnología y electrodomésticos con información clara y atención cercana.</p><div className="hero-actions"><button type="button" className="actionprimary" onClick={()=>route('category','Todos')}>Explorar productos <Icon name="chevron-right"/></button></div></div>{mobile?<img className="hero-image" src="/editorial/hero.png" alt="Tecnología y electrodomésticos, imagen editorial"/>:<div className="desktop-hero-art"><img src="/editorial/hero.png" alt="Tecnología y electrodomésticos, imagen editorial"/></div>}</>
}
export function EditorialPromos({ catalog }: { catalog: readonly Product[] }) {
  const links = shortcuts.filter(({ category, query }) =>
    catalog.some(p => p.cat === category && (!query || productMatchesSearch(p, query))),
  );
  if (!links.length) return null;
  return <nav className="home-shop-shortcuts" aria-label="Compra por lo que necesitas">
    {links.map(({title, subtitle, href, icon}) => (
      <a key={href} href={href}>
        <span className="shortcut-icon"><Icon name={icon} /></span>
        <span className="shortcut-copy"><strong>{title}</strong><small>{subtitle}</small></span>
        <Icon name="chevron-right" />
      </a>
    ))}
  </nav>;
}
export function EditorialDelivery({route}:{route:Navigate}){return <div className="shipping-banner"><div className="shipping-copy"><span>ENTREGAS S-MART LIVING</span><h2>Entrega gratis en Santo Domingo</h2><p>De nuestra tienda a tu puerta.</p><small>Fuera de Santo Domingo, te cotizamos el envío por WhatsApp. También puedes pasar a retirar.</small><button className="actionsecondary editorial-delivery-cta" type="button" onClick={()=>route('category','Todos')}>Explorar productos <Icon name="chevron-right"/></button></div><DeferredImage className="shipping-fleet" src="/editorial/fleet.jpg" width={1350} height={550} alt="Vehículo de entregas S-mart Living, imagen conceptual"/></div>}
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
export function EditorialFooter({route,mobile}:{route:Navigate;mobile:boolean}){
 return <><div className="foot-news"><h2>Recibe nuestras novedades y ofertas</h2><p>Suscripción por correo próximamente. Para consultas, escríbenos por WhatsApp.</p><div className="demo-subscribe"><input type="email" aria-label="Correo electrónico" placeholder="Correo electrónico" disabled/><button type="button" disabled>Suscribirme</button></div><div className="footer-social">{['Instagram','Facebook'].map(s=><button disabled key={s} type="button">{s}</button>)}<a className="footer-whatsapp" href="https://wa.me/18099101481" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp: 809-910-1481 (abre en otra pestaña)">WhatsApp 809-910-1481</a></div></div><div className="foot-groups">{groups.map(g=><details key={g.title} open={!mobile||undefined}><summary>{g.title}<Icon name="chevron-right"/></summary>{g.items.map(item=>item==='Nuestra tienda'?<button key={item} type="button" onClick={()=>route('category','Todos')}>{item}</button>:<details className="foot-info" key={item}><summary>{item}<Icon name="chevron-right"/></summary><p>{information[item]}</p></details>)}</details>)}</div><p className="foot-copy">© {new Date().getFullYear()} S-mart Living. Todos los derechos reservados.</p></>
}
