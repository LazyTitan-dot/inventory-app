export type Point = [number, number];
export const CENTER: Point = [-69.927978515625, 18.46658376764727];
export const SHOP_ADDRESS = 'C. Viriato Fiallo 18, Julieta Morales, Santo Domingo 10127';
// Adjacent street reference, not a surveyed entrance. Show this as approximate until adjusted.
export const SHOP_BLOCK = projectLocation(18.4708126, -69.9454002)!;
const city = /\b(?:santo domingo(?: de guzman)?|distrito nacional)\b/;
const outsideDistrict = /\b(?:santo domingo (?:este|oeste|norte)|fuera de santo domingo)\b/;
const prefix = /^(?:entrega en santo domingo|direccion de entrega|entrega)\s*:\s*/;
const clean = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();

// Same east/south Web Mercator plane as the offline map. One scene unit is 800 m.
export function projectLocation(lat: number, lng: number): Point | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>=85 || Math.abs(lng)>180) return null;
  const rad = Math.PI / 180;
  const south = (v: number) => Math.asinh(Math.tan(v*rad));
  const k = 6378137 * Math.cos(CENTER[1] * rad);
  const x = (lng-CENTER[0])*k*rad, y = (south(CENTER[1])-south(lat))*k;
  return Math.abs(x)>9800 || Math.abs(y)>7700 ? null : [x/800,y/800];
}

export function coordinates([x,y]: Point): Point {
  const rad = Math.PI / 180;
  const k = 6378137 * Math.cos(CENTER[1]*rad);
  return [Math.atan(Math.sinh(Math.asinh(Math.tan(CENTER[1]*rad))-y*800/k))/rad,
    CENTER[0]+x*800/(k*rad)];
}

type Location = {
  address: string;
  pickup: boolean;
  pos: Point | null;
  outside?: boolean;
  explicit?: boolean;
  estimated?: boolean;
  zone?: string;
};

export function destination(text?: string | null): Location {
  const raw = String(text || '').trim();
  const footer = raw.match(/(?:^|\r?\n)Ubicaci[oó]n de entrega:[ \t]*([^\r\n]*)$/i);
  const address = footer ? raw.slice(0, footer.index).trim() : raw;
  const pickup = /^(?:retiro\b|pasar a retirar\b|recoger\b)/i.test(address);
  const point = footer?.[1]?.match(/^(-?\d{1,2}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  const location: Location = {address,pickup,pos:null,explicit:!!footer};
  if (pickup || !point) return location;
  const lat = Number(point[1]), lng = Number(point[2]);
  if (Math.abs(lat)>=85 || Math.abs(lng)>180) return location;
  location.pos=projectLocation(lat,lng);
  location.outside=!location.pos;
  return location;
}

function identify(address: string) {
  const normalized=clean(address);
  if (!city.test(normalized) || outsideDistrict.test(normalized)) return null;
  const parts=normalized.replace(prefix,'').split(/[,\n]+/).map(s=>s.trim()).filter(Boolean);
  const street=parts[0]?.replace(/^(?:calle\b|c\.|c\/)\s*/,'')
    .replace(/\s+(?:n(?:um(?:ero)?|o)?\.?\s*)?#?\s*(\d+[a-z]?)$/,' #$1')
    .replace(/\s+/g,' ');
  if (!street || !/^.{4,} #\d+[a-z]?$/.test(street)) return null;
  const details = parts.slice(1).filter(s=>!city.test(s) && !/^(?:republica dominicana|codigo postal|referencia|nota|telefono|\d{5})\b/.test(s))
    .map(s=>s.replace(/\b(?:apto?|apartamento|unidad|suite|piso)\b[. #:-]*[a-z0-9-]+\b/g,' ')
      .replace(/^(?:\s*)(?:edificio|edif\.?|residencial|res\.?|torre)\s+/,'')
      .replace(/[^a-z0-9]+/g,' ').trim()).filter(Boolean);
  return { street, details };
}

// Order histories can identify a building but are never treated as a new GPS fix.
// Require a numbered street and the same multiword building or an exact address.
// Reject conflicting historical pins. No customer data leaves the signed-in view.
export function resolveAddresses<T extends Location>(rows: T[]): T[] {
  const candidates=new Map<string, {pos:Point; details:string[]; address:string}[]>();
  for(const row of rows){
    if(!row.pos||row.pickup||row.estimated||!row.explicit)continue;
    const key=identify(row.address);
    if(!key)continue;
    const existing=candidates.get(key.street)??[];
    existing.push({pos:row.pos,details:key.details,address:row.address});
    candidates.set(key.street,existing);
  }
  return rows.map(row=>{
    if(row.pos||row.pickup||row.outside||row.explicit)return row;
    const key=identify(row.address);
    if(!key)return row;
    const possible=candidates.get(key.street);
    if(!possible?.length)return row;
    const matches=possible.filter(other=>{
      if(clean(other.address)===clean(row.address))return true;
      const a=key.details[0],b=other.details[0];
      if(!a||!b||Math.min(a.length,b.length)<7)return false;
      const common=a.length<=b.length?a:b;
      // Some checkout versions appended the neighborhood to the building.
      return common.split(' ').length>=2 && (a===b || (common.split(' ').length>=3 &&
        (a.startsWith(b+' ')||b.startsWith(a+' '))));
    });
    const pos=matches[0]?.pos;
    if(!pos||matches.some(m=>Math.hypot(pos[0]-m.pos[0],pos[1]-m.pos[1])*800>40))return row;
    return {...row,pos,estimated:true};
  });
}

// Only use a separate sector component for the public-facing map tag. Never show
// a street, apartment, phone number or customer name on the map.
export function sectorLabel(address: string) {
  const parts=address.split(/[,\n]+/).map(s=>s.trim());
  const ix=parts.findIndex((s,i)=>i>0&&/^(?:santo domingo(?: de guzman)?|distrito nacional)$/.test(clean(s)));
  const sector=parts[ix-1];
  if(ix<2||!sector||sector.length>29||!/^\p{L}[\p{L} .'-]+$/u.test(sector)||
    /\b(?:apt|apto|apartamento|torre|calle|edif|edificio|residencial|res|santo domingo|piso|referencia)\b/.test(clean(sector)))return '';
  return sector;
}
