import { describe, expect, it } from 'vitest';
import { coordinates, destination, projectLocation, resolveAddresses, sectorLabel } from './locations';

const current = 'Entrega en Santo Domingo: Jardin del Rio #15, Los Tres Arcos APT 20, Sector Norte, Santo Domingo, Distrito Nacional, Código postal: 10000';
const previous = 'Calle Jardín del Río 15, Apto 7 Los Tres Arcos Sector Sur, Santo Domingo de Guzmán, Distrito Nacional';
const withPin = (address: string, pin='18.46, -69.92')=>destination(address+'\nUbicación de entrega: '+pin);

describe('Pulso address resolution',()=>{
  it('uses a consistent previous building pin despite accents, street prefix and apartment placement',()=>{
    const old=withPin(previous);
    const pending=destination(current);
    const [match]=resolveAddresses([pending, old]);
    expect(match?.pos).toEqual(old.pos);
    expect(match?.estimated).toBe(true);
    expect(pending.pos).toBeNull();
    expect(sectorLabel(current)).toBe('Sector Norte');
    expect(sectorLabel(previous)).toBe('');
  });
  it('leaves an explicit point authoritative, including coordinates outside the local map',()=>{
    const original=withPin(current,'18.45, -69.94');
    expect(resolveAddresses([original, withPin(previous)])[0]).toBe(original);
    const outside=withPin(current,'19.41, -70.69');
    expect(resolveAddresses([outside,withPin(previous)])[0]).toMatchObject({outside:true,pos:null});
    const broken=withPin(current,'99, -69.92');
    expect(resolveAddresses([broken, withPin(previous)])[0]?.pos).toBeNull();
  });
  it('does not substitute an ambiguous, unrelated, unnumbered or pickup destination',()=>{
    const old=withPin(previous);
    for(const value of [current.replace('#15','#150'),current.replace('#15',''),current.replace('Los Tres Arcos','Las Tres Torres'),
       current.replace('Santo Domingo,','Santo Domingo Norte,'),'Retiro en tienda. '+current,'']){
      expect(resolveAddresses([destination(value),old])[0]?.pos).toBeNull();
    }
    expect(resolveAddresses([destination(current),old,withPin(previous,'18.48, -69.96')])[0]?.pos).toBeNull();
    expect(withPin('Retiro en tienda.').pos).toBeNull();
    expect(sectorLabel('Calle Prueba #2, Apartamento B, Santo Domingo')).toBe('');
  });
  it('preserves alignment between the stored latitude and longitude and the local map',()=>{
    const point=projectLocation(18.46,-69.90)!;
    const [lat,lng]=coordinates(point);
    expect(lat).toBeCloseTo(18.46,8);
    expect(lng).toBeCloseTo(-69.90,8);
    expect(projectLocation(Number.NaN,-69.9)).toBeNull();
  });
});
