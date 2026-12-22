import { test, expect } from './adaptation-fixtures';

const photo = 'https://phase5-fixture.supabase.co/catalog-photo-test.png';
const tinyPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jX1YAAAAASUVORK5CYII=', 'base64');

for (const width of [320, 390, 1440]) {
  test('opens an enlarged image independently of product details at ' + width, async ({ page, featureData }) => {
    featureData.products[0]!.images = [photo];
    await page.route(photo, (route) => route.fulfill({ status: 200, contentType: 'image/png', body: tinyPng }));
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/inventario');
    const list = page.locator(width >= 921 ? '.catalog-desktop' : '.catalog-mobile');
    const thumbnail = list.getByRole('button', { name: 'Ampliar foto de Fixture Nevera de prueba' });
    await expect(thumbnail).toBeVisible();
    const initial = await page.evaluate(() => location.href);

    if (width >= 921) {
      await thumbnail.focus();
      await page.keyboard.press('Enter');
    } else {
      await thumbnail.click();
    }
    const preview = page.getByRole('dialog', { name: 'Foto: Fixture Nevera de prueba' });
    await expect(preview).toBeVisible();
    await expect(preview.getByRole("button", { name: "Foto siguiente" })).toHaveCount(0);
    await expect(preview.getByRole('button', { name: 'Cerrar ventana', exact: true })).toBeFocused();
    const image = preview.getByRole('img', { name: 'Fixture Nevera de prueba', exact: true });
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(0);
    const box = await image.boundingBox();
    expect(box?.width).toBeGreaterThan(200);
    expect(box?.height).toBeGreaterThan(300);
    expect(await image.evaluate(e => getComputedStyle(e).objectFit)).toBe('contain');
    expect(await page.evaluate(() => location.href)).toBe(initial);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (width >= 921) await page.keyboard.press('Escape');
    else await preview.getByRole('button', { name: 'Cerrar ventana', exact: true }).click();
    await expect(preview).toHaveCount(0);
    await expect(thumbnail).toBeFocused();

    await list.getByRole('button', { name: /^Fixture Nevera de prueba/ }).click();
    await expect(page.getByRole('dialog').getByRole('heading', { name: 'Fixture Nevera de prueba' })).toBeVisible();
    await expect(preview).toHaveCount(0);
  });
}

test('does not show a zoom action for products without a photo', async ({ page }) => {
  await page.goto('/inventario');
  await expect(page.getByRole('heading', { name: 'Inventario', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Ampliar foto/ })).toHaveCount(0);
});

for (const width of [320, 1440]) {
  test('browses all valid images in the preview without leaving the list at ' + width, async ({ page, featureData }) => {
    const second = photo.replace('.png', '-second.png');
    const third = photo.replace('.png', '-third.png');
    featureData.products[0]!.images = [photo, second, '', second, third];
    await page.route(/catalog-photo-test(?:-second|-third)?\.png$/, (route) =>
      route.fulfill({ status: 200, contentType: 'image/png', body: tinyPng }));
    await page.setViewportSize({ width, height: 680 });
    await page.goto('/inventario');
    const list = page.locator(width >= 921 ? '.catalog-desktop' : '.catalog-mobile');
    const trigger = list.getByRole('button', { name: 'Ampliar foto de Fixture Nevera de prueba' });
    await trigger.click();
    const preview = page.getByRole('dialog', { name: 'Foto: Fixture Nevera de prueba' });
    const counter = preview.getByRole('status');
    const picture = preview.getByRole('img', { name: 'Fixture Nevera de prueba', exact: true });
    const next = preview.getByRole('button', { name: 'Foto siguiente' });
    const previous = preview.getByRole('button', { name: 'Foto anterior' });
    await expect(counter).toHaveText('Foto 1 de 3');
    await expect(picture).toHaveAttribute('src', photo);
    await expect(next).toBeInViewport();
    if (width >= 921) {
      await page.keyboard.press('ArrowRight');
    } else {
      const stage = (await preview.locator('.inventory-photo-stage').boundingBox())!;
      const cdp = await page.context().newCDPSession(page);
      const y = Math.round(stage.y + stage.height / 2);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: Math.round(stage.x + stage.width * 0.8), y }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: Math.round(stage.x + stage.width * 0.2), y }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await expect(counter).toHaveText('Foto 2 de 3');
    await expect(picture).toHaveAttribute('src', second);
    await next.click();
    await expect(counter).toHaveText('Foto 3 de 3');
    await expect(picture).toHaveAttribute('src', third);
    await next.click();
    await expect(counter).toHaveText('Foto 1 de 3');
    await previous.click();
    await expect(counter).toHaveText('Foto 3 de 3');
    await expect(page).toHaveURL(/\/inventario$/);
    await expect(page.getByRole('dialog')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(counter).toHaveText('Foto 1 de 3');
  });
}

for (const { width, height } of [{ width: 1280, height: 910 }, { width: 390, height: 740 }, { width: 844, height: 390 }]) {
  test('fits and centers high resolution photos at ' + width + ' × ' + height, async ({ page, featureData }) => {
    const photos = [
      { url: photo, width: 1600, height: 1600 },
      { url: photo.replace('.png', '-portrait.png'), width: 960, height: 1800 },
      { url: photo.replace('.png', '-wide.png'), width: 1800, height: 840 },
    ];
    featureData.products[0]!.images = photos.map((image) => image.url);
    for (const image of photos) {
      await page.route(image.url, (route) => route.fulfill({
        status: 200,
        contentType: 'image/svg+xml',
        body: `<svg xmlns="http://www.w3.org/2000/svg" width="${image.width}" height="${image.height}"><rect width="100%" height="100%" fill="navy"/><rect y="95%" width="100%" height="5%" fill="orange"/></svg>`,
      }));
    }

    await page.setViewportSize({ width, height });
    await page.goto('/inventario');
    const list = page.locator(width >= 921 ? '.catalog-desktop' : '.catalog-mobile');
    await list.getByRole('button', { name: 'Ampliar foto de Fixture Nevera de prueba' }).click();
    const dialog = page.getByRole('dialog', { name: 'Foto: Fixture Nevera de prueba' });
    const picture = dialog.getByRole('img', { name: 'Fixture Nevera de prueba', exact: true });
    const next = dialog.getByRole('button', { name: 'Foto siguiente' });
    for (const image of photos) {
      await expect(picture).toHaveAttribute('src', image.url);
      await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalHeight)).toBe(image.height);
      const fit = await picture.evaluate((img) => {
        const frame = img.parentElement!.getBoundingClientRect();
        const rect = img.getBoundingClientRect();
        const style = getComputedStyle(img);
        return { inset: [rect.top - frame.top, rect.right - frame.right, rect.bottom - frame.bottom, rect.left - frame.left],
          objectFit: style.objectFit, objectPosition: style.objectPosition };
      });
      expect(fit.inset.map(Math.abs).every((delta) => delta <= 1)).toBe(true);
      expect(fit.objectFit).toBe('contain');
      expect(fit.objectPosition).toBe('50% 50%');
      await expect(next).toBeInViewport({ ratio: 1 });
      await next.click();
    }
  });
}
