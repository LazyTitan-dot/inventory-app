import { describe, expect, it } from 'vitest';
import { isDetailedPhone, storeDisplay } from './storeDisplay';

function label(category: string, brand: string, model: string, variantName: string) {
  const name = [brand, model, variantName].join(' · ');
  return storeDisplay({ category, brand, model, variantName, name });
}

describe('Pulso shelf recognition', () => {
  it('distinguishes TV variants with the same model and both formats of inch marks', () => {
    expect(label('tv', 'Samsung', 'U8000H', '65″ · Nuevo').title).toBe('Samsung 65″');
    expect(label('tv', 'Samsung', 'U8000H', '55 pulgadas').title).toBe('Samsung 55″');
    expect(label('tv', 'Samsung', 'S90FD', '55" OLED 4K')).toMatchObject({
      title: 'Samsung 55″', subtitle: 'TV OLED',
    });
  });

  it('prioritizes explicit measurements and never guesses a capacity from the model', () => {
    expect(label('refrigerator', 'Samsung', 'RS28A500ASR', 'Nevera de 27.4 pies³'))
      .toMatchObject({ title: 'Samsung 27.4 pies³', subtitle: 'Nevera' });
    expect(label('refrigerator', 'LG', 'LG2600', 'Nevera · 4 puertas').size).toBe('');
    expect(label('washing_machine', 'LG', 'WM', '4,5 pies cúbicos · frontal').size).toBe('4.5 pies³');
    expect(label('air_conditioner', 'A', 'AC18', 'Blanco · 18,000 BTU · WiFi · R32').size).toBe('18,000 BTU');
    expect(label('dryer', 'Samsung', 'DV25FG60BVBE', 'Secadora · eléctrica').size).toBe('4.0 pies³');
    expect(label('dryer', 'Samsung', 'DV25FG60BVBE', 'Secadora · 7 kg').size).toBe('7 kg');
    expect(label('dishwasher', 'LG', 'LDNTH753S', 'Lavavajillas').size).toBe('24″');
    expect(label('dishwasher', 'LG', 'LDNTH753S-XX', 'Lavavajillas').size).toBe('');
  });

  it('keeps accessory displays separate from the attached appliances', () => {
    expect(label('other','LG','KSTK4','Kit de apilamiento de 27 pulgadas')).toMatchObject({
      kind: 'stacking', title: 'LG 27″', subtitle: 'Kit de apilamiento',
    });
    expect(label('other','Samsung','SKK-8K','Kit para lavadora y secadora').kind).toBe('stacking');
    expect(label('other','LG','WDP6W','Pedestal blanco de 27 pulgadas').kind).toBe('pedestal');
    expect(label('washing_machine','LG','WD200','Lavadora de pedestal').kind).toBe('washing_machine');
    expect(label('washing_machine','LG','WD200CV','Lavadora de pedestal SideKick'))
      .toMatchObject({title:'LG 3.5 kg', subtitle:'Lavadora pedestal'});
    expect(label('other','Cuisinart','BBQ Set','Set de 5 piezas').kind).toBe('bbq');
    expect(label('other','Marca','AX900','Repuesto').kind).toBe('other');
  });

  it('keeps other phone plaques and their full accessible names', () => {
    expect(label('phone','Apple','iPhone 14 Pro Max','128 GB')).toMatchObject({
      title: 'iPhone 14 Pro…', subtitle: '', pin: 'Apple · iPhone 14 Pro Max · 128 GB',
    });
  });

  it('reserves the detailed model only for the Black Titanium iPhone 16 Pro Max', () => {
    const item = { category: 'phone', brand: 'Apple', model: 'iPhone 16 Pro Max', variantName: '256 GB · Black Titanium', name: '' };
    expect(isDetailedPhone(item)).toBe(true);
    expect(storeDisplay(item).title).toBe('iPhone 16 Pro Max');
    expect(isDetailedPhone({ ...item, variantName: '512 GB · Titanio negro' })).toBe(true);
    expect(isDetailedPhone({ ...item, variantName: '256 GB · Desert Titanium' })).toBe(false);
    expect(isDetailedPhone({ ...item, model: 'iPhone 16 Pro' })).toBe(false);
    expect(isDetailedPhone({ ...item, model: 'iPhone 14 Pro Max' })).toBe(false);
  });

  it('keeps the brand and measurement readable for long product names', () => {
    const ac = label('air_conditioner','BLACK+DECKER','BX','12,000 BTU · SEER 19');
    expect(ac.title).toBe('BLACK+DECKER');
    expect(ac.subtitle).toBe('Aire · 12,000 BTU');
    expect(label('stove','BLACK+DECKER','BX','Gas · 30 pulgadas').subtitle).toBe('Estufa de gas');
    expect(label('microwave','Samsung','ME','Microondas de 2.1 pies³').title).toBe('Samsung 2.1 pies³');
  });
});
