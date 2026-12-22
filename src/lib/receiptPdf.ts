/**
 * Create a local, multipage PDF from the displayed commercial receipt.
 * Canvas preserves Spanish/Unicode text and the exact official PNG logo. Each
 * page is encoded as a 2x-resolution JPEG; no customer data leaves the device.
 * A small PDF 1.4 image writer avoids adding a network-loaded dependency.
 */
const PAGE_W = 595, PAGE_H = 842, SCALE = 2, MARGIN = 32;
const utf8 = new TextEncoder();
const bytes = (s: string) => utf8.encode(s);

function assemblePdf(images: Uint8Array[], width: number, height: number): Blob {
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  const offsets = [0];
  let offset = 0;
  const append = (chunk: string | Uint8Array) => {
    const part = typeof chunk === 'string' ? bytes(chunk) : new Uint8Array(chunk);
    chunks.push(part); offset += part.byteLength;
  };
  function obj(id: number, content: string, stream?: Uint8Array) {
    offsets[id] = offset;
    append(`${id} 0 obj\n${content}`);
    if (stream) { append('\nstream\n'); append(stream); append('\nendstream'); }
    append('\nendobj\n');
  }
  append('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  const kids = images.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  obj(2, `<< /Type /Pages /Count ${images.length} /Kids [${kids}] >>`);
  images.forEach((image, i) => {
    const page = 3 + i * 3, bitmap = page + 1, contents = page + 2;
    obj(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /XObject << /Im0 ${bitmap} 0 R >> >> /Contents ${contents} 0 R >>`);
    obj(bitmap, `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.byteLength} >>`, image);
    const drawing = bytes(`q\n${PAGE_W} 0 0 ${PAGE_H} 0 0 cm\n/Im0 Do\nQ\n`);
    obj(contents, `<< /Length ${drawing.byteLength} >>`, drawing);
  });
  const xref = offset;
  append(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (const entry of offsets.slice(1)) append(`${String(entry).padStart(10, '0')} 00000 n \n`);
  append(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks, { type: 'application/pdf' });
}

const displayed = (node: Element | null | undefined) =>
  node instanceof HTMLElement ? node.innerText.trim() : node?.textContent?.trim() || '';

function wrapped(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split(/\r?\n/)) {
    let current = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= width) { current = candidate; continue; }
      if (current) { lines.push(current); current = ''; }
      for (const glyph of Array.from(word)) {
        if (current && ctx.measureText(current + glyph).width > width) {
          lines.push(current); current = '';
        }
        current += glyph;
      }
    }
    lines.push(current);
  }
  return lines;
}
function jpeg(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (!blob) { reject(new Error('PDF image encoding failed')); return; }
    void blob.arrayBuffer().then(value => resolve(new Uint8Array(value)), reject);
  }, 'image/jpeg', .94));
}

export async function createReceiptPdf(receipt: HTMLElement, number: string, kind: 'sale' | 'purchase'): Promise<Blob> {
  const purchase = kind === 'purchase';
  const logo = receipt.querySelector<HTMLImageElement>('.sales-receipt-logo');
  if (!logo) throw new Error('Receipt logo missing');
  await logo.decode();
  if (!logo.naturalWidth || !logo.naturalHeight) throw new Error('Receipt logo unavailable');
  const receiptLogo: HTMLImageElement = logo;

  const heading = receipt.querySelector('.commerce-document-heading');
  const contact = receipt.querySelector('.commerce-document-contact');
  const table = receipt.querySelector('table');
  const totals = receipt.querySelector('.commerce-totals');
  if (!heading || !contact || !table || !totals) throw new Error('Incomplete receipt');

  // The iOS PDF and desktop print use the same printable values. They do not
  // change the actual sale, tax record, or the dark-mode document on screen.
  const printText = (element: Element | null | undefined) =>
    element?.querySelector('.receipt-print-only')?.textContent?.trim() || displayed(element);
  const title = displayed(heading.querySelector('h2')) || (purchase ? 'Orden de compra' : 'Recibo de venta');
  const date = displayed(heading.querySelector('p')) || number;
  const status = displayed(heading.querySelector('.badge')) || (purchase ? '' : 'Completada');
  const contacts = Array.from(contact.children).slice(0, 2).map(group =>
    Array.from(group.children).map(displayed).filter(Boolean));
  const issuer = purchase ? Array.from(heading.querySelectorAll('small')).map(displayed).join(' · ') : '';
  const context = purchase ? Array.from(receipt.querySelectorAll('.commerce-inline-note p')).map(displayed) : [];
  const progress = purchase ? receipt.querySelector('.purchase-order-progress') : null;
  const metrics = Array.from(progress?.querySelectorAll('.purchase-progress-metrics > div') ?? []).map(metric => ({
    label: displayed(metric.querySelector('span')),
    count: displayed(metric.querySelector('strong')),
  }));
  const itemRows = Array.from(table.querySelectorAll('tbody tr')).map(row => {
    const cells = Array.from(row.children);
    const meta = displayed(cells[0]?.querySelector('.commerce-table-meta'));
    const parts = meta.split(' · ');
    const reference = parts.length > 1 ? parts.pop() || '' : '';
    return {
      title: displayed(cells[0]?.querySelector('strong')) || 'Artículo',
      detail: parts.join(' · ') || meta,
      reference,
      serials: Array.from(cells[0]?.querySelectorAll('.receipt-serial-number') || []).map(displayed),
      warranty: Array.from(cells[0]?.querySelectorAll('small:not(.receipt-serial-number)') || [])
        .map(displayed).filter(value => value && (purchase || !value.includes('Sin vínculo')) &&
          value !== displayed(cells[0]?.querySelector('.commerce-table-meta'))).join(' · '),
      quantity: printText(cells[1]),
      received: purchase ? Array.from(cells[2]?.children ?? []).map(displayed).join(' · ') : '',
      unit: printText(cells.at(-2)),
      amount: printText(cells.at(-1)),
    };
  });
  const totalRows = Array.from(totals.children)
    .filter(element => !element.classList.contains('receipt-tax-row'))
    .map(element => Array.from(element.children).map(printText));
  const noteGroup = receipt.querySelector('.commerce-document-notes');
  const noteLabel = displayed(noteGroup?.querySelector('strong'));
  const notes = Array.from(noteGroup?.querySelectorAll('p:not(.sales-screen-footer, .order-footer)') || [])
    .map(displayed).filter(Boolean);
  const disclaimer = notes.pop() || '';
  const footer = displayed(receipt.querySelector('.sales-print-footer, .order-footer')) ||
    'Gracias por su compra. Conserve este recibo.';

  const canvas = document.createElement('canvas');
  canvas.width = PAGE_W * SCALE;
  canvas.height = PAGE_H * SCALE;
  const drawingContext = canvas.getContext('2d', { alpha: false });
  if (!drawingContext) throw new Error('Canvas unavailable');
  const ctx: CanvasRenderingContext2D = drawingContext;
  ctx.scale(SCALE, SCALE);
  ctx.textBaseline = 'top';

  const navy = '#102b48';
  const ink = '#193651';
  const muted = '#48647b';
  const teal = '#006889';
  const rule = '#cddfe9';
  const right = PAGE_W - MARGIN;
  const width = right - MARGIN;
  const contentTop = 132;
  const bottom = PAGE_H - 65;
  const pageSpace = bottom - contentTop;
  const images: Uint8Array[] = [];
  let y = 0;

  // Load the same face as the app before measuring. Offline devices can
  // still print with the system fallback if the local font is unavailable.
  const font = (size: number, weight = 550) =>
    `${weight} ${size}px "Pulso Manrope", Arial, sans-serif`;
  await document.fonts.load(font(12)).catch(() => undefined);
  const body = font(11);
  const small = font(10);
  const label = font(9.5, 800);
  const subhead = font(13, 800);
  type TextLine = { value: string; face: string; color: string; height: number };
  const rows = (value: string, max: number, face = body, color = ink, height = 16): TextLine[] => {
    ctx.font = face;
    return wrapped(ctx, value, max).filter(Boolean).map(text => ({ value: text, face, color, height }));
  };
  const depth = (lines: TextLine[]) => lines.reduce((sum, item) => sum + item.height, 0);

  function text(value: string, x: number, top: number, face: string, color: string,
    align: CanvasTextAlign = 'left', max = width) {
    ctx.fillStyle = color;
    ctx.font = face;
    ctx.textAlign = align;
    ctx.fillText(value, x, top, max);
  }
  function paragraph(lines: TextLine[], x: number, top: number) {
    for (const item of lines) {
      text(item.value, x, top, item.face, item.color);
      top += item.height;
    }
  }
  function box(x: number, top: number, w: number, h: number, radius: number,
    fill: string | CanvasGradient) {
    ctx.beginPath();
    ctx.roundRect(x, top, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function wash(x: number, w: number, from: string, to: string) {
    const gradient = ctx.createLinearGradient(x, 0, x + w, 0);
    gradient.addColorStop(0, from);
    gradient.addColorStop(1, to);
    return gradient;
  }
  const band = wash(MARGIN, width, '#102b48', '#094d70');
  const edge = wash(0, PAGE_W, '#0b3857', '#14bcdb');
  const badge = status === 'Cancelada' ? ['#fce8e8', '#98273c'] as const
    : status === 'Completada' || status === 'Recibida' ? ['#e0f6ee', '#096648'] as const
    : ['#e8f0fa', navy] as const;
  const [, ...dateParts] = date.split(' · ');
  const stamp = dateParts.join(' · ') || (date === number ? '' : date);

  function beginPage() {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    box(0, 0, PAGE_W, 8, 0, edge);
    // Use the unmodified transparent logo at its own aspect ratio.
    const w = 145;
    ctx.save();
    // Keep the white lettering legible against paper. The shadow follows
    // the PNG's alpha channel, including its transparent outer corners.
    ctx.shadowColor = '#082f57';
    ctx.shadowBlur = 2 * SCALE;
    ctx.shadowOffsetY = .55 * SCALE;
    ctx.drawImage(receiptLogo, MARGIN, 34, w, w * receiptLogo.naturalHeight / receiptLogo.naturalWidth);
    ctx.restore();

    text(title, right, 27, font(24, 800), navy, 'right', width - 175);
    text(number, right, 62, font(13, 800), teal, 'right', width - 175);
    text(stamp, right, 83, body, muted, 'right', width - 175);
    box(MARGIN, 115, width, 1, 0, rule);
    y = contentTop;
  }

  async function finishPage() {
    box(MARGIN, bottom + 12, width, 1, 0, rule);
    text(number, MARGIN, bottom + 24, font(9.5, 700), muted, 'left', width - 98);
    text(`Página ${images.length + 1}`, right, bottom + 24, small, muted, 'right', 90);
    box(0, PAGE_H - 8, PAGE_W, 8, 0, edge);
    images.push(await jpeg(canvas));
  }
  async function nextPage() {
    await finishPage();
    beginPage();
  }

  // Fit complete lines, even when a sale has hundreds of serials or a long
  // free-form note. Never split a glyph or draw over the page footer.
  function takeLines(lines: TextLine[], available: number) {
    let count = 0;
    for (const item of lines) {
      if (item.height > available) break;
      available -= item.height;
      count++;
    }
    return lines.splice(0, count);
  }

  beginPage();
  if (issuer) {
    const lines = rows(issuer, width, font(10, 700), muted, 15);
    while (lines.length) {
      const part = takeLines(lines, bottom - y);
      paragraph(part, MARGIN, y);
      y += depth(part);
      if (lines.length || y + 104 > bottom) await nextPage();
    }
    y += 6;
  }
  const split = MARGIN + Math.round(width * .60);
  const contactLines = (values: string[], max: number) => values.flatMap((value, index) => {
    if (index === 0) return rows(value.toLocaleUpperCase('es'), max, label, teal, 18);
    if (index === 1) return rows(value, max, subhead, navy, 20);
    return rows(value, max, small, muted, 15);
  });
  const customer = contactLines(contacts[0] ?? [], split - MARGIN - 34);
  const payment = contactLines(contacts[1] ?? [], right - split - 34);
  const badgeFace = font(10, 750);
  ctx.font = badgeFace;
  const badgeWidth = Math.min(right - split - 34, ctx.measureText(status).width + 27);
  let badgeDrawn = false;
  do {
    const left = takeLines(customer, bottom - y - 32);
    const other = takeLines(payment, bottom - y - 59);
    const showBadge = !badgeDrawn && !payment.length;
    const height = Math.max(82, 29 + depth(left), 29 + depth(other) + (showBadge ? 27 : 0));
    box(MARGIN, y, width, height, 10, wash(MARGIN, width, '#f1f6fa', '#e9f7fb'));
    box(split, y + 15, 1, height - 30, 0, '#c6dfe9');
    paragraph(left, MARGIN + 16, y + 14);
    paragraph(other, split + 16, y + 14);
    if (showBadge) {
      badgeDrawn = true;
      const badgeTop = y + 18 + depth(other);
      box(split + 16, badgeTop, badgeWidth, 21, 11, badge[0]);
      box(split + 24, badgeTop + 8, 5, 5, 3, badge[1]);
      text(status, split + 34, badgeTop + 4, badgeFace, badge[1], 'left', badgeWidth - 24);
    }
    y += height + (purchase ? 14 : 22);
    if (customer.length || payment.length) await nextPage();
  } while (customer.length || payment.length);

  // Keep the actual receipt counts and condition labels from this order.
  if (progress) {
    const height = metrics.length ? 79 : 33;
    if (y + height > bottom) await nextPage();
    text(displayed(progress.querySelector('h3')), MARGIN, y, subhead, navy);
    const progressText = Array.from(progress.querySelectorAll('.purchase-progress strong, .purchase-progress small, .purchase-progress-missing'))
      .map(displayed).join(' · ');
    text(progressText, right, y + 1, font(11, 700), teal, 'right', width - 180);
    const col = width / Math.max(1, metrics.length);
    metrics.forEach((metric, i) => {
      const x = MARGIN + col * i;
      box(x, y + 26, col - 10, 1, 0, rule);
      text(metric.label, x, y + 33, small, muted, 'left', col - 12);
      text(metric.count, x, y + 48, font(15, 800), navy, 'left', col - 12);
    });
    y += height;
  }
  for (const note of context) {
    const lines = rows(note, width - 26, body, ink, 16);
    while (lines.length) {
      if (y + 56 > bottom) await nextPage();
      const part = takeLines(lines, bottom - y - 20);
      box(MARGIN, y, width, depth(part) + 18, 6, '#f1f6fa');
      box(MARGIN, y, 3, depth(part) + 18, 1, teal);
      paragraph(part, MARGIN + 13, y + 9);
      y += depth(part) + 29;
    }
  }

  // Right-align figures and keep product identifiers on a full-width line.
  const itemX = MARGIN + 12;
  const qtyX = MARGIN + 263;
  const priceX = MARGIN + 389;
  const amountX = right - 12;
  const headerHeight = 34;
  function tableHeader() {
    box(MARGIN, y, width, headerHeight, 7, band);
    const face = font(10.5, 750);
    text('Producto', itemX, y + 9, face, '#fff');
    text('Cant.', qtyX, y + 9, face, '#fff', 'right');
    text(purchase ? 'Costo unitario' : 'Precio unitario', priceX, y + 9, face, '#fff', 'right');
    text('Importe', amountX, y + 9, face, '#fff', 'right');
    y += headerHeight;
  }
  let needsHeader = true;
  const columnWidth = qtyX - itemX - 47;
  for (const item of itemRows) {
    const product = [
      ...rows(item.title, columnWidth, subhead, navy, 20),
      ...rows(item.detail, columnWidth, body, ink, 18),
      ...rows(item.reference ? 'Ref. ' + item.reference : '', width - 24, small, muted, 16),
      ...rows(item.received ? 'Recibido: ' + item.received : '', width - 24, font(10.5, 700), teal),
      ...item.serials.flatMap(value => rows(value, width - 24, font(10.5, 700), teal)),
      ...rows(item.warranty, width - 24, small, muted),
    ];
    // Move a regular item as a unit. An exceptionally tall item continues
    // under repeated column headers, with its amounts printed exactly once.
    const itemHeight = depth(product) + 24;
    const fitsPage = itemHeight + headerHeight <= pageSpace;
    const startHeight = fitsPage ? itemHeight : 110;
    if (y + (needsHeader ? headerHeight : 0) + startHeight > bottom) {
      await nextPage();
      needsHeader = true;
    }
    if (needsHeader) tableHeader();
    needsHeader = false;
    text(item.quantity, qtyX, y + 13, body, ink, 'right', 36);
    text(item.unit, priceX, y + 13, body, ink, 'right', priceX - qtyX - 8);
    text(item.amount, amountX, y + 12, font(12, 800), navy, 'right', amountX - priceX - 8);
    do {
      const part = takeLines(product, bottom - y - 24);
      paragraph(part, itemX, y + 12);
      y += depth(part) + 24;
      box(MARGIN, y - 1, width, 1, 0, rule);
      if (product.length) {
        await nextPage();
        tableHeader();
        text(item.title + ' · continuación', itemX, y + 10, font(11, 750), navy, 'left', width - 24);
        y += 19;
      }
    } while (product.length);
  }

  // Preserve the displayed breakdown, including the separate purchase tax line.
  const summaryW = 266;
  const summaryX = right - summaryW;
  const summary = totalRows.map(([key = '', value = '']) => {
    const total = key.toLocaleLowerCase('es') === 'total';
    return { key, value, total, height: total ? 49 : purchase ? 26 : 30 };
  });
  const summaryHeight = 16 + summary.reduce((h, row) => h + row.height, 0);
  const noteWidth = summaryX - MARGIN - 25;
  const getNotes = (maxWidth: number) => [
    ...rows(noteLabel.toLocaleUpperCase('es'), maxWidth, label, teal, 20),
    ...notes.flatMap(note => rows(note, maxWidth, body, ink, 17)),
  ];
  const shortNotes = getNotes(noteWidth);
  const separateNotes = depth(shortNotes) > summaryHeight + 44;
  const noteLines = separateNotes ? getNotes(width) : shortNotes;
  const legalLines = rows(disclaimer, width - 10, small, muted, 15);
  const thanks = rows(footer, width - 20, font(13, 750), navy, 19);
  const closingHeight = depth(legalLines) + depth(thanks) + 34;
  const summarySpace = separateNotes ? summaryHeight : Math.max(summaryHeight, depth(noteLines) + 10);
  const summaryGap = purchase ? 14 : 22;
  const desired = summarySpace + summaryGap + 12 + closingHeight + (separateNotes ? 22 + depth(noteLines) : 0);
  if (y + (desired <= pageSpace ? desired : summarySpace + summaryGap) > bottom) await nextPage();
  y += summaryGap;
  let top = y + 8;
  box(summaryX, y, summaryW, summaryHeight, 10, '#f1f6fa');
  for (const row of summary) {
    if (row.total) {
      box(summaryX, top + 1, summaryW, 44, 7, wash(summaryX, summaryW, navy, '#065a7b'));
      text(row.key, summaryX + 13, top + 13, font(14, 750), '#fff');
      text(row.value, right - 13, top + 10, font(18, 800), '#fff', 'right', summaryW - 79);
    } else {
      text(row.key, summaryX + 13, top + 6, font(10.5), ink, 'left', 108);
      text(row.value, right - 13, top + 6, font(11, 700), ink, 'right', summaryW - 138);
    }
    top += row.height;
  }
  if (separateNotes) {
    // Use the full paper width for long notes instead of wasting half of
    // each additional page beside a summary that has already been printed.
    y += summaryHeight + 22;
    while (noteLines.length) {
      if (bottom - y < 55) await nextPage();
      const part = takeLines(noteLines, bottom - y);
      paragraph(part, MARGIN, y);
      y += depth(part);
    }
  } else {
    paragraph(noteLines, MARGIN, y + 8);
    y += summarySpace;
  }

  if (y + Math.min(closingHeight + 12, pageSpace) > bottom) await nextPage();
  y = Math.max(y + 12, bottom - closingHeight - 40);
  box(PAGE_W / 2 - 16, y, 32, 2, 1, '#0aa9ce');
  y += 14;
  for (const item of [...thanks, ...legalLines]) {
    if (y + item.height > bottom) await nextPage();
    text(item.value, PAGE_W / 2, y, item.face, item.color, 'center');
    y += item.height;
  }
  await finishPage();
  return assemblePdf(images, canvas.width, canvas.height);
}
