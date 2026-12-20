// Run against the built Storefront. Never forwards order requests to production.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { catalogWidths } from '../src/integration/catalog-image.ts';
import { storeOrigin as publicOrigin } from '../src/integration/product-links.ts';

const origin = process.env.TEST_STORE_ORIGIN || 'http://127.0.0.1:4188';
const displayed = process.env.TEST_CHECKOUT_PRODUCT === '18';
const slug = displayed ? 'p-98b211d2-5489-4a5d-a229-9d8013ca3dc6' : 'p-ba83cab3-7764-4107-a82d-126c29d58e53';
const id = displayed ? 'ea906094-1f0a-43f8-9ca0-f1c9eedc68b9' : '481663ec-27d7-4bcf-b374-180b463ca8f5';
const path = '/producto/' + slug;
const key = 'sml.cart.v1';
const [catalog, campaigns] = await Promise.all(['products', 'content'].map(async (part) => {
  const res = await fetch(publicOrigin + '/api/catalog/v1/' + part, { signal: AbortSignal.timeout(25000) });
  assert.equal(res.status, 200);
  return res.json();
}));
const product = catalog.products.find(p=>p.id===id);
assert.ok(product?.available);
const money = minor => 'RD$ ' + (minor / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });
async function draft(link, minor) {
  await link.waitFor({state:'visible'});
  const url = new URL(await link.getAttribute('href'));
  assert.equal(url.origin + url.pathname, 'https://wa.me/18099101481');
  assert.deepEqual([...url.searchParams.keys()], ['text']);
  const text = url.searchParams.get('text');
  assert.ok(text.includes('1 × ' + product.brand + ' ' + product.name.split(' · ')[0]));
  assert.ok(text.includes('Total de productos: ' + money(minor)));
  assert.doesNotMatch(text, /Cliente de prueba|809-555-0100|Dirección ficticia|Sector manual de prueba/);
  return text;
}
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] });
try {
  for (const width of [320, 390, 1440, 1875]) {
    const mobile = width < 831;
    const method = width===320 ? 'pickup' : width===390 ? 'outside' : 'santo-domingo';
    const pickup = method==='pickup';
    const page = await b.newPage({ viewport:{width,height:width===320?640:900}, isMobile:mobile, hasTouch:mobile });
    page.setDefaultTimeout(15000);
    if(width===1440||width===1875){
      await page.context().grantPermissions(['geolocation']);
      await page.context().setGeolocation({latitude:width===1875?18.4604:18.46,longitude:-69.94,accuracy:width===1875?420:20});
    } else {
      await page.addInitScript(()=>{
        Object.defineProperty(navigator,'geolocation',{value:{watchPosition(_,fail){queueMicrotask(()=>fail({code:1}));return 0;},clearWatch(){}}});
      });
    }
    const errors = [];
    const orderData = [];
    let revised = false;
    page.on('pageerror', err => errors.push(err.message));
    await page.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { value: '1' }));
    await page.route('**/*', async (r) => {
      if (r.request().method() === 'GET') {
        if (!r.request().url().startsWith(origin+'/')) return r.continue();
        const requested = new URL(r.request().url());
        // Exercise the local resizing route for card and cart renditions.
        const source = requested.pathname.startsWith('/api/catalog/v1/media/') && !requested.searchParams.has('w')
          ? publicOrigin + requested.pathname + requested.search : requested;
        const res = await fetch(source, { signal: AbortSignal.timeout(20000) });
        return r.fulfill({ status:res.status, contentType:res.headers.get('content-type')??undefined, body:Buffer.from(await res.arrayBuffer()) });
      }
      if (r.request().url() !== origin+'/api/orders/v1' || r.request().method() !== 'POST') return r.abort();
      const body = r.request().postDataJSON();
      assert.deepEqual(Object.keys(body).sort(), ['address', 'email', 'expectedTotalMinor', 'id', 'items', 'name', 'paymentMethod', 'phone']);
      assert.equal(body.paymentMethod, 'cash');
      orderData.push({ id:body.id, quantity:body.items[0]?.quantity, total:body.expectedTotalMinor, address:body.address });
      if (orderData.length === 1) {
        revised = true;
        return r.fulfill({ status:409, json:{ error:'mock conflict' } });
      }
      return r.fulfill({ status:202, json:{ id:body.id, status:'received' } });
    });
    await page.route('https://tile.openstreetmap.org/**', r=>r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jX1YAAAAASUVORK5CYII=','base64')}));
    await page.route('**/api/geocode/reverse', async r=>{
      if(width===1875){
        assert.deepEqual(r.request().postDataJSON(),{lat:18.46,lng:-69.94,mode:'area'});
        return r.fulfill({json:{address:null,precision:'area',components:{street:'No rellenar',neighborhood:'No rellenar',city:'Santo Domingo',province:'Distrito Nacional',provinceCode:'DO-01',postalCode:'99999'}}});
      }
      assert.deepEqual(r.request().postDataJSON(),{lat:18.46,lng:-69.94});
      await r.fulfill({json:{address:'Calle de prueba GPS, Santo Domingo',precision:'street',components:{street:'Calle de prueba GPS',neighborhood:'Sector de prueba',city:'Santo Domingo',province:'Distrito Nacional',provinceCode:'DO-01',postalCode:'10101'}}});
    });
    await page.route('**/api/geocode/autocomplete', r=>r.fulfill({json:{suggestions:[{address:'Calle de prueba, Santiago',precision:'street',lat:19.45,lng:-70.69}]}}));
    await page.route('**/api/catalog/v1/content', (r) => r.fulfill({json:campaigns}));
    await page.route('**/api/catalog/v1/products', (r) => r.fulfill({json: !revised ? catalog : {
      ...catalog, products:catalog.products.map(p=>p.id===id ? {...p,priceMinor:p.priceMinor+100,price:p.price+1} : p),
    }}));
    await page.goto(origin+path,{ waitUntil:'domcontentloaded', timeout:30000 });
    const add = page.locator('#shop .pdp-add:visible').first();
    await add.waitFor({state:'visible'});
    if (mobile) {
      const configuration = page.locator(displayed ? '.iphone-option-grid:visible' : '.pdp-configuration:visible');
      const box = await configuration.boundingBox();
      const bar = await page.locator('#mobileDetailBar').boundingBox();
      assert.ok(box && bar && box.y >= 0 && box.y + box.height <= bar.y, 'Storage is above the fixed purchase bar');
      assert.match(await configuration.innerText(), displayed ? /256 GB/ : /512 GB/);
    }
    const delivery = page.locator('.pdp-grid:visible .tv-delivery');
    const deliverySummary = delivery.locator('summary');
    await deliverySummary.waitFor({state:'visible'});
    assert.match(await deliverySummary.innerText(), /Entrega gratis en Santo Domingo/);
    assert.match(await deliverySummary.innerText(), /Envío nacional por cotizar/);
    await deliverySummary.click();
    await delivery.locator('p').waitFor({state:'visible'});
    assert.match(await delivery.locator('p').innerText(), /transferencia o en efectivo contra entrega/i);
    await deliverySummary.click();
    assert.equal(await page.locator('#shop [data-pdp-add]:visible').count(), 1);
    const originalUrl = page.url();
    await add.click();
    const toast = page.locator('#conceptToast.visible').filter({ hasText: '1 unidad añadida al carrito' });
    await toast.waitFor({state:'visible'});
    assert.equal(page.url(), originalUrl);
    assert.ok(await add.isVisible());
    assert.equal(await page.locator('.commerce-summary:visible').count(), 0);
    const cart = page.locator(mobile ? '#shop [data-mobiletab="carrito"]:visible'
      : '#shop [data-dialog="carrito"]:visible').first();
    if (mobile) {
      const notice = await toast.boundingBox(), bar = await page.locator('#mobileDetailBar').boundingBox();
      assert.ok(notice && bar && notice.y + notice.height <= bar.y, 'Toast sits above the fixed purchase bar');
      assert.equal(await cart.isVisible(), true, 'Cart remains accessible from the product header');
    }
    await cart.click();
    const summary=page.locator('.commerce-summary:visible');
    await summary.getByText('Resumen del pedido',{exact:true}).waitFor({state:'visible'});
    assert.match(await summary.innerText(), /Entrega en Santo Domingo\s+Gratis/);
    assert.match(await summary.innerText(), /en menos de una hora/);
    const cartMessage = await draft(summary.getByRole('link',{name:'WhatsApp 809-910-1481'}), product.priceMinor);
    assert.match(cartMessage, /¿me ayudan con mi carrito\?/i);
    assert.match(await summary.innerText(), /transferencia bancaria o efectivo contra entrega/i);
    const subtotal=await summary.locator('strong').first().innerText();
    const checkThumbnail = async (thumb, expected) => {
      await thumb.waitFor({state:'visible'});
      const bounds = await thumb.boundingBox();
      assert.ok(bounds && Math.abs(bounds.width - expected) < 1 && Math.abs(bounds.height - expected) < 1);
      const img = thumb.locator('img');
      await img.evaluate(async el => {
        await el.decode();
        if (!el.naturalWidth) throw Error('Product thumbnail did not load');
      });
      const thumbnail = new URL(await img.evaluate(el => el.currentSrc));
      assert.equal(thumbnail.origin, new URL(origin).origin);
      assert.equal(thumbnail.pathname, product.img);
      assert.ok(catalogWidths.includes(Number(thumbnail.searchParams.get('w'))));
      const framing = await img.evaluate(el => getComputedStyle(el).transform);
      assert.match(framing, displayed ? /matrix\(1\.5,/ : /matrix\(2\.4,/);
    };
    await checkThumbnail(page.locator('.checkout-items .commerce-photo:visible').first(), mobile ? (width <= 380 ? 76 : 88) : 108);
    const start = page.getByRole('button',{name:'Continuar con el pedido',exact:true});
    const submit = page.getByRole('button',{name:'Enviar solicitud sin pagar',exact:true});
    const form = page.locator('.web-order-form:visible');
    const cashLabel = pickup ? 'Efectivo al retirar' : 'Efectivo contra entrega';
    const review = async () => {
      const count = orderData.length;
      await form.getByRole('button',{name:'Continuar al pago'}).click();
      const pay = form.locator('.co-pay');
      const cash = pay.locator('input[name=payment][value=cash]');
      if (count === 0) {
        assert.equal(await pay.locator('[name=payment]:checked').count(), 0);
        await pay.getByText(cashLabel, {exact:true}).click();
      }
      assert.equal(await cash.isChecked(), true);
      await form.getByRole('button',{name:'Revisar pedido'}).click();
      assert.match(await form.locator('.co-review').innerText(), pickup ? /Retiro/ : /Dirección ficticia de prueba/);
      assert.ok((await form.locator('.co-review').innerText()).includes(cashLabel));
      assert.equal(orderData.length,count);
    };
    const fill = async () => {
      if(pickup) await form.getByRole('button',{name:'Pasar a retirar',exact:true}).click();
      await form.locator('[name=name]').fill('Cliente de prueba');
      await form.locator('[name=phone]').fill('809-555-0100');
      if(!pickup){
        await form.locator('[name=address]').fill('Dirección ficticia de prueba');
        await form.locator('[name=unit]').fill('Edificio de prueba, apto. 4B');
        await form.locator('[name=city]').fill(method==='outside'?'Santiago':'Santo Domingo');
        await form.locator('[name=province]').selectOption(method==='outside'?'Santiago':'Distrito Nacional');
        await form.locator('[name=postal]').fill('10101');
      } else assert.equal(await form.locator('[name=address]').count(),0);
      assert.equal(await form.locator('[name=consent]').count(),0);
      assert.match(await form.locator('#checkout-data-use').innerText(),/gestionar tu pedido y responderte por WhatsApp/);
    };
    await start.click();
    await page.getByRole('heading',{name:'Completa tu pedido'}).waitFor();
    const whatsapp = summary.locator('.checkout-whatsapp');
    const deliveryMessage = await draft(whatsapp, product.priceMinor);
    assert.match(deliveryMessage, /¿me ayudan a completar mi pedido\?/i);
    assert.notEqual(deliveryMessage, cartMessage);
    await checkThumbnail(summary.locator('.commerce-photo').first(), mobile ? (width <= 380 ? 68 : 76) : 86);
    const toggle = summary.locator('.checkout-summary-toggle');
    const payment = summary.locator('.checkout-payment p').first();
    const subtotalRow = summary.locator('.checkout-subtotal');
    if (mobile) {
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
      assert.equal(await payment.isVisible(), false);
      assert.equal(await subtotalRow.isVisible(), false);
      assert.equal(await summary.locator('.checkout-total strong').isVisible(), true);
      await toggle.click();
      assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
      assert.equal(await payment.isVisible(), true);
      assert.equal(await subtotalRow.isVisible(), true);
      await toggle.click();
      assert.equal(await payment.isVisible(), false);
      assert.equal(await whatsapp.isVisible(), true);
    } else {
      assert.equal(await toggle.isVisible(), false);
      assert.equal(await payment.isVisible(), true);
      assert.equal(await subtotalRow.isVisible(), true);
    }
    const gps=page.getByRole('button',{name:'Autocompletar con GPS',exact:true});
    assert.ok((await gps.boundingBox()).height >= 44);
    for (const name of ['unit','sector','postal']) {
      const field = form.locator('[name='+name+']');
      assert.equal(await field.isVisible(), true, name + ' should be visible before GPS or manual entry');
      assert.equal(await field.evaluate(el => el.required), false);
    }
    assert.equal(await form.locator('[name=fulfillment]').count(),0);
    assert.equal(await summary.getByText('Según la dirección', {exact:true}).count(), 0);
    assert.match(await summary.locator('.checkout-total').innerText(), /Total de productos/);
    assert.equal(await form.locator('[name=country]').inputValue(),'DO');
    assert.equal(await form.locator('[name=province] option').count(),33);
    assert.equal(await page.locator('.loc-map').count(),0);
    if(width===1440){
      const field = name => form.locator('[name='+name+']');
      const checkManual = async () => {
        assert.equal(await field('province').inputValue(), 'Santiago');
        assert.equal(await field('city').inputValue(), 'Santiago');
        assert.equal(await field('address').inputValue(), 'Calle manual 123');
        for (const key of ['sector','postal']) assert.equal(await field(key).inputValue(), '');
        assert.equal(await form.locator('[type=submit]').isEnabled(), true);
      };
      // A manual edit while the reverse lookup is pending must release checkout
      // and prevent a late response from supplying parts of another destination.
      const pending = Promise.withResolvers();
      await page.route('**/api/geocode/reverse', route => pending.resolve(route), { times:1 });
      await gps.click();
      const held = await pending.promise;
      await field('province').selectOption('Santiago');
      await field('city').fill('Santiago');
      await field('address').fill('Calle manual 123');
      await checkManual();
      await held.fulfill({json:{precision:'street',components:{street:'Otra calle',neighborhood:'Piantini',city:'Santo Domingo',province:'Distrito Nacional',postalCode:'10101'}}});
      await gps.click();
      await page.getByText(/La ubicación no coincide/).waitFor();
      await checkManual();
      await field('province').selectOption('Distrito Nacional');
      await field('city').fill('');
      await field('address').fill('');
      await gps.click();
      await page.getByText(/Revisa la dirección y añade el número/).waitFor();
      assert.equal(await form.locator('[name=address]').inputValue(),'Calle de prueba GPS');
      assert.equal(await form.locator('[name=unit]').inputValue(),'');
      assert.equal(await form.locator('[name=city]').inputValue(),'Santo Domingo');
      assert.equal(await form.locator('[name=province]').inputValue(),'Distrito Nacional');
      assert.equal(await form.locator('[name=postal]').inputValue(),'10101');
      assert.match(await summary.innerText(),/Entrega en Santo Domingo\s+Gratis/);
    } else if(width===1875) {
      await gps.click();
      await page.getByText(/Ubicación aproximada/).waitFor();
      assert.equal(await form.locator('[name=city]').inputValue(),'Santo Domingo');
      assert.equal(await form.locator('[name=province]').inputValue(),'Distrito Nacional');
      for(const name of ['address','sector','postal']) assert.equal(await form.locator('[name='+name+']').inputValue(),'');
      await page.context().setGeolocation({latitude:18.46,longitude:-69.94,accuracy:4000});
      await gps.click();
      await page.getByText(/No pudimos identificar la dirección/).waitFor();
      assert.equal(await form.locator('[name=address]').inputValue(),'');
    } else if(!pickup) {
      await gps.click();
      await page.getByText(/Permiso de ubicación denegado/).waitFor();
      assert.equal(await form.locator('[name=address]').inputValue(),'');
    }
    await fill();
    if(width===1440){
      const sector=form.locator('[name=sector]');
      assert.equal(await sector.inputValue(),'Sector de prueba');
      await sector.fill('piant');
      const option=page.getByRole('option',{name:/Piantini/});
      await option.waitFor();
      await sector.press('ArrowDown');
      await sector.press('Enter');
      assert.equal(await sector.inputValue(),'Piantini');
      assert.equal(await form.locator('[name=province]').inputValue(),'Distrito Nacional');
    } else if(!pickup) {
      await form.locator('[name=sector]').fill('Sector manual de prueba');
    }
    if(method==='outside'){
      assert.match(await summary.locator('.checkout-totals').innerText(),/Por cotizar/);
      assert.doesNotMatch(await summary.locator('.checkout-totals').innerText(),/Gratis/);
    }
    assert.equal(await page.locator('.checkout-grid--checkout:visible').evaluate(el=>getComputedStyle(el).display), 'grid');
    const summaryBox = await summary.boundingBox();
    const formBox = await form.locator('.co-content').boundingBox();
    assert.ok(summaryBox && formBox);
    if (mobile) assert.ok(summaryBox.y + summaryBox.height <= formBox.y, 'summary precedes mobile form');
    else assert.ok(formBox.x + formBox.width <= summaryBox.x, 'form left, summary right on desktop');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1), 'no horizontal scrolling');
    assert.ok(!displayed || !(await summary.innerText()).includes('Nuevo y sellado · Nuevo'));
    if (process.env.TEST_CHECKOUT_SHOTS) await page.screenshot({path:`${process.env.TEST_CHECKOUT_SHOTS}/checkout-${width}.png`, fullPage:true});
    await form.getByRole('button',{name:'Volver',exact:true}).click();
    await start.click();
    assert.equal(await form.locator('[name=phone]').inputValue(),'809-555-0100');
    if(pickup) assert.equal(await form.getByRole('heading',{name:'Datos para retirar'}).count(),1);
    else assert.equal(await form.locator('[name=province]').inputValue(),method==='outside'?'Santiago':'Distrito Nacional');
    if(!pickup) assert.equal(await form.locator('[name=address]').inputValue(),'Dirección ficticia de prueba');
    else assert.equal(await form.locator('[name=address]').count(),0);
    assert.deepEqual(JSON.parse(await page.evaluate(k=>sessionStorage.getItem(k),key)), [[id,1]]);
    await page.reload({waitUntil:'domcontentloaded'});
    await start.waitFor({state:'visible'});
    assert.equal(await summary.locator('strong').first().innerText(),subtotal);
    await start.click();
    assert.equal(await form.locator('[name=name]').inputValue(),'');
    assert.equal(await form.locator('[name=province]').inputValue(),'');
    assert.equal(await form.locator('[name=address]').inputValue(),'');
    await fill();
    if(!pickup)await form.locator('[name=sector]').fill('Sector manual de prueba');
    if(width===1440){
      await gps.click();
      await page.getByText(/La ubicación no coincide/).waitFor();
      assert.equal(await form.locator('[name=address]').inputValue(),'Dirección ficticia de prueba');
      assert.equal(await form.locator('[name=sector]').inputValue(),'Sector manual de prueba');
      assert.equal(await page.locator('.loc-map').count(),0);
    }
    await review();
    await submit.click();
    await form.getByRole('alert').getByText(/precio o las existencias/).waitFor();
    assert.equal(await submit.isEnabled(),false);
    await page.getByRole('button',{name:'Actualizar carrito',exact:true}).click();
    await start.waitFor({state:'visible'});
    assert.notEqual(await summary.locator('strong').first().innerText(),subtotal);
    await start.click();
    assert.equal(await form.locator('[name=phone]').inputValue(),'809-555-0100');
    if(pickup) assert.equal(await form.getByRole('heading',{name:'Datos para retirar'}).count(),1);
    else assert.equal(await form.locator('[name=province]').inputValue(),method==='outside'?'Santiago':'Distrito Nacional');
    if(!pickup) assert.equal(await form.locator('[name=address]').inputValue(),'Dirección ficticia de prueba');
    else assert.equal(await form.locator('[name=address]').count(),0);
    await review();
    await submit.click();
    await page.getByRole('heading',{name:'Pedido recibido',exact:true}).waitFor({state:'visible'});
    assert.equal(await page.evaluate(k=>sessionStorage.getItem(k),key),null);
    assert.equal(orderData.length,2);
    assert.equal(orderData[0].total,product.priceMinor);
    assert.equal(orderData[1].total,product.priceMinor+100);
    assert.equal(orderData[1].quantity,1);
    const prefix=pickup ? /^Retiro en tienda\./ : method==='outside' ? /^Fuera de Santo Domingo \(envío por cotizar\): / : /^Entrega en Santo Domingo: /;
    assert.match(orderData[0].address,prefix);
    assert.equal(orderData[0].address,orderData[1].address);
    assert.equal(orderData[1].address.includes('Dirección ficticia'),!pickup);
    assert.equal(orderData[1].address.includes('Código postal: 10101'),!pickup);
    assert.equal(orderData[1].address.includes('Sector manual de prueba'),!pickup);
    assert.equal(orderData[1].address.includes('Edificio de prueba, apto. 4B'),!pickup);
    assert.equal(orderData[1].address.includes('Ubicación de entrega:'),false);
    const confirmation = await draft(page.getByRole('link',{name:'Consultar mi pedido',exact:true}), orderData[1].total);
    assert.ok(confirmation.includes('Número de confirmación: ' + orderData[1].id));
    assert.ok(!confirmation.includes(orderData[0].id));
    assert.ok(confirmation.includes('Forma de pago: ' + cashLabel));
    assert.notEqual(orderData[0].id,orderData[1].id);
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'address, GPS/manual fallback, private draft, stock/price recovery, mocked receipt');
    await page.close();
  }
} finally { await b.close(); }
