import {test,expect,saleId} from './adaptation-fixtures';

// The same official transparent artwork is used in both themes and print.
const receiptLogo = '/brand/official-v1-sidebar-transparent.png';

for(const [width,theme] of [[320,'light'],[375,'dark'],[390,'dark'],[430,'light']] as const){
 test('iPhone Sales V2.4: receipt logo screen vs print '+width+' '+theme,async({page},testInfo)=>{
  await page.emulateMedia({colorScheme:theme,media:'screen'});
  await page.setViewportSize({width,height:844});
  await page.goto('/ventas?documento='+saleId);
  const modal=page.getByRole('dialog',{name:'VEN-PRUEBA-001'});
  const logo=modal.getByRole('img',{name:'S-mart Living',exact:true});
  await expect(logo).toBeVisible();
  await expect(logo).toHaveAttribute('src',receiptLogo);
  await expect(logo).toHaveCSS('content','normal');
  await expect(logo).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  await expect(logo).toHaveCSS('background-image','none');
  await expect(logo).toHaveCSS('padding','0px');
  const brand=await page.request.get(receiptLogo);
  expect(brand.ok()).toBe(true);
  expect(brand.headers()['content-type']).toMatch(/image\/png/);
  await page.screenshot({path:testInfo.outputPath('mobile-receipt-screen-'+width+'-'+theme+'.png'),fullPage:true});
  await page.emulateMedia({colorScheme:theme,media:'print'});
  const printLogo=page.locator('dialog.sales-detail-v1 .retail-print img.sales-receipt-logo');
  await expect(printLogo).toHaveAttribute('src',receiptLogo);
  await expect(printLogo).toHaveCSS('content','normal');
  await expect(printLogo).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  await expect(page.locator('dialog.sales-detail-v1 .retail-print')).toHaveCSS('background-color','rgb(255, 255, 255)');
  await expect(printLogo).toHaveCSS('background-image','none');
  await expect(page.locator('.sales-detail-v1 .retail-print')).toContainText('No es un comprobante fiscal');
  await expect(page.locator('.sales-detail-v1 .retail-print')).toContainText('9,440.00');
 });
 test('iPhone Sales V2.4: red trash remains functional and touch accessible '+width+' '+theme,async({page},testInfo)=>{
  await page.emulateMedia({colorScheme:theme,media:'screen'});
  await page.setViewportSize({width,height:844});
  await page.goto('/ventas');
  const search=page.getByRole('textbox',{name:'Buscar productos para agregar'});
  await search.fill('TEST0001');await search.press('Enter');
  await page.getByRole('button',{name:'Ver pedido',exact:true}).click();
  const modal=page.getByRole('dialog',{name:'Pedido y cobro'});
  const remove=modal.getByRole('button',{name:/Quitar Nevera de prueba Blanco/});
  await expect(remove).toBeVisible();
  const geometry=await remove.evaluate(el=>{
   const st=getComputedStyle(el),svg=el.querySelector('svg')!;
   return {color:st.color,stroke:getComputedStyle(svg).stroke,
     width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height};
  });
  expect(geometry.color).toBe(theme==='dark'?'rgb(255, 120, 134)':'rgb(180, 35, 59)');
  expect(geometry.stroke).toBe(geometry.color);
  expect(geometry.width).toBeGreaterThanOrEqual(44);
  expect(geometry.height).toBeGreaterThanOrEqual(44);
  await page.screenshot({path:testInfo.outputPath('mobile-cart-trash-'+width+'-'+theme+'.png'),fullPage:true});
  await remove.click();
  await expect(modal.getByText('Agrega productos para comenzar.')).toBeVisible();
  const total = modal.locator('.commerce-grand-total');
  await expect(total.getByText('Total a cobrar', {exact:true})).toBeVisible();
  await expect(total.getByText('RD$0.00', {exact:true})).toBeVisible();
  await expect(modal.getByRole('spinbutton', {name:'Cantidad de Nevera de prueba Blanco'})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
}
