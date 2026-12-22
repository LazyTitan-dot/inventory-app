import {test,expect,saleId} from './adaptation-fixtures';

// The same official transparent artwork is used in both themes and print.
const receiptLogo = '/brand/official-v1-sidebar-transparent.png';

for(const theme of ['dark','light'] as const){
 test('Windows sale receipt uses transparent official art on screen and white paper '+theme,async({page},testInfo)=>{
  await page.emulateMedia({colorScheme:theme,media:'screen'});
  await page.setViewportSize({width:1280,height:900});
  await page.goto('/ventas?documento='+saleId);
  const detail=page.getByRole('dialog',{name:'VEN-PRUEBA-001'});
  const logo=detail.getByRole('img',{name:'S-mart Living',exact:true});
  await expect(logo).toBeVisible();
  await expect(logo).toHaveAttribute('src',receiptLogo);
  await expect(logo).toHaveCSS('content','normal');
  await expect(logo).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  await expect(logo).toHaveCSS('background-image','none');
  await expect(logo).toHaveCSS('padding','0px');
  const brand=await page.request.get(receiptLogo);
  expect(brand.ok()).toBe(true);
  expect(brand.headers()['content-type']).toMatch(/image\/png/);
  await page.screenshot({path:testInfo.outputPath('windows-receipt-screen-'+theme+'.png'),fullPage:true});

  await page.emulateMedia({media:'print',colorScheme:theme});
  // Print media hides the modal from the accessibility tree; the receipt DOM still exists.
  const printLogo=page.locator('dialog.sales-detail-v1 .retail-print img.sales-receipt-logo');
  await expect(printLogo).toHaveAttribute('src',receiptLogo);
  await expect(printLogo).toHaveCSS('content','normal');
  await expect(printLogo).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  await expect(page.locator('dialog.sales-detail-v1 .retail-print')).toHaveCSS('background-color','rgb(255, 255, 255)');
  await expect(printLogo).toHaveCSS('background-image','none');
  const receipt=page.locator('.sales-detail-v1 .retail-print');
  await expect(receipt).toContainText('9,440.00');
  await expect(receipt).toContainText('No es un comprobante fiscal');
 });
 test('Windows cart remove is red and remains functional '+theme,async({page})=>{
  await page.emulateMedia({colorScheme:theme,media:'screen'});
  await page.setViewportSize({width:1280,height:850});
  await page.goto('/ventas');
  const search=page.getByRole('textbox',{name:'Buscar productos para agregar'});
  await search.fill('TEST0001');await search.press('Enter');
  const cart=page.getByRole('region',{name:'Documento actual'});
  await expect(cart.getByRole('spinbutton',{name:'Cantidad de Nevera de prueba Blanco'})).toHaveValue('1');
  const remove=cart.getByRole('button',{name:/Quitar Nevera de prueba Blanco/});
  await expect(remove).toBeVisible();
  const computed=await remove.evaluate(el=>{
   const style=getComputedStyle(el);
   const svg=el.querySelector('svg')!;
   return {button:style.color,icon:getComputedStyle(svg).stroke,height:el.getBoundingClientRect().height,width:el.getBoundingClientRect().width};
  });
  const channels=computed.icon.match(/[\d.]+/g)?.map(Number)||[];
  expect(channels.length).toBeGreaterThanOrEqual(3);
  expect(channels[0]!).toBeGreaterThan(channels[1]!);
  expect(channels[0]!).toBeGreaterThan(channels[2]!);
  expect(computed.height).toBeGreaterThanOrEqual(30);
  expect(computed.width).toBeGreaterThanOrEqual(30);
  await remove.click();
  await expect(cart.getByText('Agrega productos para comenzar.')).toBeVisible();
  await expect(cart.getByRole('spinbutton',{name:'Cantidad de Nevera de prueba Blanco'})).toHaveCount(0);
  const total = cart.locator('.commerce-grand-total');
  await expect(total.getByText('Total a cobrar', {exact:true})).toBeVisible();
  await expect(total.getByText('RD$0.00', {exact:true})).toBeVisible();
 });
}
test('iPhone dark uses the transparent receipt logo and red cart remove',async({page})=>{
 await page.emulateMedia({colorScheme:'dark',media:'screen'});
 await page.setViewportSize({width:390,height:844});
 await page.goto('/ventas?documento='+saleId);
 const logo=page.getByRole('dialog',{name:'VEN-PRUEBA-001'})
   .getByRole('img',{name:'S-mart Living',exact:true});
 await expect(logo).toHaveAttribute('src',receiptLogo);
 await expect(logo).toHaveCSS('content','normal');
 await page.emulateMedia({media:'print',colorScheme:'dark'});
 const logoInPrint=page.locator('dialog.sales-detail-v1 .retail-print img.sales-receipt-logo');
 await expect(logoInPrint).toHaveCSS('content','normal');
 await expect(logoInPrint).toHaveAttribute('src',receiptLogo);
 await page.emulateMedia({media:'screen',colorScheme:'dark'});
 await page.goto('/ventas');
 const search=page.getByRole('textbox',{name:'Buscar productos para agregar'});
 await search.fill('TEST0001');await search.press('Enter');
 await page.getByRole('button',{name:'Ver pedido',exact:true}).click();
 const remove=page.getByRole('dialog',{name:'Pedido y cobro'}).getByRole('button',{name:/Quitar Nevera de prueba Blanco/});
 await expect(remove).toBeVisible();
 const style=await remove.evaluate(el=>getComputedStyle(el).color);
 expect(style).toBe('rgb(255, 120, 134)');
});
