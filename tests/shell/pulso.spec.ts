import { test, expect } from './fixtures';

test('Pulso rail retains accessible navigation and search focus, including after reload', async ({ page }) => {
  await page.setViewportSize({width:1440, height:900});
  await page.goto('/');
  const rail = page.getByRole('navigation', {name:'Navegación principal'});
  const links = rail.getByRole('link');
  const names = await links.allTextContents();
  const collapse = page.getByRole('button', {name:'Contraer navegación'});
  await collapse.press('Enter');
  const expand = page.getByRole('button', {name:'Expandir navegación'});
  await expect(expand).toHaveAttribute('aria-expanded','false');
  await page.reload();
  await expect(expand).toBeVisible();
  expect(await links.allTextContents()).toEqual(names);
  await rail.getByRole('link', {name:'Clientes', exact:true}).press('Enter');
  await expect(page.getByRole('heading', {name:'Clientes', exact:true})).toBeVisible();
  await expand.press('Enter');
  await expect(collapse).toHaveAttribute('aria-expanded','true');
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog').getByRole('combobox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(collapse).toBeFocused();
});

test('Pulso on a small phone keeps settings actions reachable and honors reduced motion', async ({ page }) => {
  await page.setViewportSize({width:320, height:640});
  await page.emulateMedia({reducedMotion:'reduce', colorScheme:'dark'});
  await page.goto('/configuracion');
  const more = page.getByRole('button', {name:'Más secciones'});
  await expect(more).toHaveAttribute('aria-description','Sección actual: Configuración');
  for (const label of ['Descartar cambios y cargar vista actual', 'Guardar configuración']) {
    const action = page.getByRole('button', { name: label, exact:true });
    await action.scrollIntoViewIfNeeded();
    const box = (await action.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x+box.width).toBeLessThanOrEqual(320);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole('link', {name:'Inicio · S-Mart Living'}).click();
  await expect(page.getByRole('heading',{ name:'Resumen', exact:true })).toBeVisible();
  expect(await page.evaluate(() => document.getAnimations().filter(animation =>
    animation instanceof CSSAnimation && animation.animationName.startsWith('pulso-')
  ).length)).toBe(0);
});
