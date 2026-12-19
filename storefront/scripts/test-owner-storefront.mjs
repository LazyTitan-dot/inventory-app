// Run in storefront/ after npm run build. Requires the existing root Playwright dev dependency.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium,webkit} from 'playwright';
const out=process.env.EVIDENCE_DIR||'test-results';
mkdirSync(out,{recursive:true});
const origin='http://127.0.0.1:4193';
const child=spawn(process.execPath,['--require',resolve('scripts/isolated-origin.cjs'),'node_modules/next/dist/bin/next','start','-p','4193','-H','127.0.0.1'],
 {env:{...process.env,OWNER_STOREFRONT_TEST:'isolated',NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture_only'},stdio:'inherit'});
try{
 for(let i=0;i<100;i++){
  try{const r=await fetch(origin+'/api/catalog/v1/products');assert.equal((await r.json()).products[0].slug,'producto-aislado');break;}
  catch(e){if(i===99)throw e;await delay(150);}
 }
 for(const [engine,width] of [[chromium,1440],[webkit,390],[webkit,320],[webkit,430]]){
  const mobile=engine===webkit;
  const b=await engine.launch(mobile?{}:{executablePath:process.env.CHROMIUM_PATH});
  try{
   for(const colorScheme of ['light','dark']){
    const ctx=await b.newContext({viewport:{width,height:mobile?844:1000},isMobile:mobile,hasTouch:mobile,colorScheme,serviceWorkers:'block'});
    const page=await ctx.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',r=>r.request().url().startsWith(origin+'/')&&r.request().method()==='GET'?r.continue():r.abort());
    page.setDefaultTimeout(8000);
    await page.goto(origin+'/producto/producto-aislado');
    const story=page.locator('.sl-story:visible');
    await story.waitFor();
    assert.equal(await story.locator('article').count(),2);
    assert.match(await story.innerText(),/Potencia Pro/);
    await story.scrollIntoViewIfNeeded();
    await story.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode()})));
    const sizes=await story.evaluate(n=>({width:n.getBoundingClientRect().width,overflow:n.scrollWidth-n.clientWidth,
      cols:getComputedStyle(n.querySelector('.sl-cards')).gridTemplateColumns.split(' ').length,
      right:n.getBoundingClientRect().right,left:n.getBoundingClientRect().left,
      fits:[...n.querySelectorAll('h4,h5,p,dd,dt')].every(x=>x.scrollWidth<=x.clientWidth+1)}));
    assert.ok(sizes.width>180&&sizes.overflow<=1&&sizes.left>=-1&&sizes.right<=width+1&&sizes.fits,JSON.stringify(sizes));
    assert.equal(sizes.cols,mobile?1:2);
    if(colorScheme==='light'){
      await page.setViewportSize({width,height:mobile?2000:2600});
      await story.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForTimeout(340);
      await story.screenshot({path:out+'/'+engine.name()+'-'+width+'.png',animations:'disabled'});
      await page.setViewportSize({width,height:mobile?844:1000});
    }
    await page.locator('[data-gallery="1"]:visible').click();
    assert.equal(await page.locator('[data-gallery="1"]:visible').getAttribute('aria-pressed'),'true');
    await page.locator('.pdp-photo:visible').click();
    const close=page.locator('#viewerClose:visible');
    await close.waitFor();
    if(mobile){
      const scale=await page.locator('#viewerCanvas:visible').evaluate(el=>{
        const gesture=(name,gap)=>{
          const event=new Event(name,{bubbles:true,cancelable:true});
          Object.defineProperty(event,'touches',{value:gap?[{clientX:100-gap,clientY:120},{clientX:100+gap,clientY:120}]:[]});
          el.dispatchEvent(event);
        };
        gesture('touchstart',25);gesture('touchmove',50);gesture('touchend',0);
        return el.style.getPropertyValue('--touch-zoom');
      });
      assert.equal(scale,'2');
      await page.waitForTimeout(300);
      const box=await close.boundingBox();
      assert.ok(box && box.x>=0 && box.y>=0 && box.x+box.width<=width && box.y+box.height<=844, JSON.stringify(box));
      await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
    }else await close.click();
    await close.waitFor({state:'hidden'});
    assert.equal(await page.locator(mobile ? '#mobileDetailPrice:visible' : '.pdp-grid:visible .pdp-price').innerText(), 'RD$ 70,900.00');
    assert.equal(await page.locator('[data-pdp-add]:visible').count(),1);
    const detailUrl=page.url();
    await page.locator('.pdp-add:visible').click();
    await page.locator('#conceptToast.visible').filter({hasText:'1 unidad añadida al carrito'}).waitFor();
    assert.equal(page.url(),detailUrl);
    await page.locator(mobile?'[data-mobiletab="carrito"]:visible':'[data-dialog="carrito"]:visible').first().click();
    await page.locator('.web-order-submit:visible').click();
    await page.locator('.web-order-form input[name=name]:visible').waitFor();
    assert.match(await page.locator('.commerce-summary:visible').innerText(),/70,900/);
    await page.goBack();await page.locator('.pdp-grid:visible').waitFor();
    await page.route('**/api/catalog/description/*',route=>route.fulfill({json:{headline:'<script>bad()</script>',features:[],specs:[]}}));
    await page.reload();await page.locator('.pdp-lower:visible p').filter({hasText:'Descripción básica de respaldo.'}).first().waitFor();
    await page.waitForTimeout(120);assert.equal(await story.count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS',engine.name(),b.version(),width,colorScheme,'story, gallery, zoom viewer, price, cart, checkout form, back, plain fallback',JSON.stringify(sizes));
    await ctx.close();
   }
  }finally{await b.close();}
 }
}finally{child.kill();}
