// The storefront renders in a shadow root; this stylesheet is installed inside it.
export const checkoutStyles = `/* The order flow is self-contained; do not change cards or layouts elsewhere. */
:is(#desktopCommerce, #mobileCommerce) .checkout-shell {
  width: min(100%, 1160px);
  margin-inline: auto;
  padding: clamp(12px, 2.5vw, 32px) clamp(10px, 2.3vw, 24px) 32px;
  box-sizing: border-box;
  color: #122641;
  text-align: left;
  overflow-wrap: anywhere;
  --checkout-border: #dce6f0;
  --checkout-muted: #4a6078;
}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-path {display:flex; justify-content:space-between; flex-wrap:wrap; align-items:center; gap:6px 12px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-back {display:inline-flex; align-items:center; gap:6px; width:fit-content; min-height:44px; padding:4px 0; color:#14568f; border:0; background:transparent; font:inherit; font-size:14px; font-weight:650; cursor:pointer}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-back svg {width:15px; height:15px; transform:rotate(180deg)}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-steps {display:flex; gap:10px; align-items:center; color:var(--checkout-muted); font-size:13px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-steps [aria-current] {padding:5px 10px; color:#134875; background:#e5f2ff; border-radius:999px; font-weight:750}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-title {margin:9px 0 20px; color:#10243d; font-size:clamp(26px, 3vw, 39px); letter-spacing:-.035em; line-height:1.1}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-title:focus {outline:none}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-grid {display:grid; grid-template-columns:minmax(0, 1.55fr) minmax(0, 1fr); gap:18px; align-items:start}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-grid--checkout {grid-template-areas:"details summary"}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-grid--cart {grid-template-areas:"items summary"}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-panel {min-width:0; padding:clamp(14px, 2vw, 24px); border:1px solid var(--checkout-border); border-radius:20px; background:white; box-shadow:0 10px 24px rgba(17,50,87,.055)}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell h3 {margin:0; color:#142945; font-size:18px; letter-spacing:-.02em; line-height:1.25}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-items {grid-area:items}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-items h3 span {margin-left:5px; color:var(--checkout-muted); font-size:14px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-details {grid-area:details}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-summary {grid-area:summary; display:grid; gap:14px; width:auto; margin:0; }
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .commerce-item {--cart-photo-size:108px; display:grid; grid-template-columns:var(--cart-photo-size) minmax(0,1fr) auto; gap:12px; align-items:center; padding:14px 0 0; margin:0; border:0; border-radius:0; background:none; box-shadow:none; text-align:left; min-width:0}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .commerce-item + .commerce-item {margin-top:12px; border-top:1px solid var(--checkout-border)}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .commerce-photo {width:var(--cart-photo-size); height:var(--cart-photo-size); padding:2px; box-sizing:border-box; display:grid; place-items:center; border:1px solid #e8eef5; background:white; border-radius:12px; overflow:hidden}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .commerce-photo img {display:block; width:100%; height:100%; object-fit:contain; transform-origin:center}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .commerce-item-name {font-size:14px; line-height:1.35; font-weight:700}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .commerce-item-brand {font-size:12px; color:#276296}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .commerce-item-price {font-size:14px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .commerce-item-actions {display:grid; justify-items:end; gap:2px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .commerce-quantity button {min-width:30px; min-height:34px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .commerce-remove {min-height:36px; font-size:13px; color:#435e76}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-summary-items {border-top:1px solid var(--checkout-border)}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-summary-items .commerce-item {--cart-photo-size:86px; grid-template-columns:var(--cart-photo-size) minmax(0,1fr) auto; gap:10px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-totals {display:grid; gap:8px; font-size:14px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-totals > div, :is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-submit > div {display:flex; flex-wrap:wrap; align-items:baseline; justify-content:space-between; gap:4px 8px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-totals .checkout-total {border-top:1px solid var(--checkout-border); margin-top:3px; padding-top:11px; font-weight:750}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-total small {display:block; font-weight:500}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-total strong, :is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-submit strong {font-size:20px; white-space:nowrap}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-free {color:#176345}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-payment {display:grid; gap:4px; padding:12px; background:#f1f7fc; border-radius:12px; font-size:14px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-payment p, :is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-message p {margin:0}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell small {color:var(--checkout-muted); line-height:1.45}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-message {display:grid; gap:10px; max-width:650px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-reference {font-family:monospace; user-select:all}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .web-order-form, :is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-fields, :is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-address, :is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-contact, :is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-contact-fields {display:grid; gap:12px; margin:0; min-width:0}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-fields {border:0; padding:0; gap:16px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-contact-fields {grid-template-columns:repeat(2,minmax(0,1fr))}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-contact-fields label:last-child {grid-column:1/-1}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-address {max-width:540px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .web-order-form label {display:grid; gap:6px; font-size:14px; text-align:left; min-width:0}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .web-order-form input:not([type=checkbox]):not([type=radio]), :is(#desktopCommerce, #mobileCommerce) .checkout-shell .web-order-form select {font:inherit; box-sizing:border-box; width:100%; min-width:0; border:1px solid #a5b9ce; background:#fff; color:#13283e; border-radius:10px; padding:10px 11px; min-height:44px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell :is(input,select,button):focus-visible {outline:3px solid #0473be; outline-offset:2px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-address-locator {display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:6px 10px; padding:8px 10px; font-size:14px; font-weight:650; background:#f1f8ff; border:1px solid #ccdef1; border-radius:12px; min-width:0}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-gps {display:flex; align-items:center; justify-content:center; gap:6px; min-height:36px; border:1px solid #8db5d7; border-radius:999px; padding:6px 12px; background:#fff; color:#075ca8; font:inherit; font-weight:700; cursor:pointer}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-gps:disabled {opacity:.7; cursor:wait}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-address small {color:#435b73; line-height:1.45}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-pickup-link {justify-self:start; border:0; border-radius:5px; padding:3px 0; min-height:36px; background:none; color:#075a9f; font:inherit; font-size:14px; text-decoration:underline; cursor:pointer}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-address-feedback {font-size:14px; color:#304961}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-sector {display:grid; gap:6px; position:relative; min-width:0}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-sector ul:not([hidden]) {z-index:3; display:block; list-style:none; position:absolute; top:100%; inset-inline:0; margin:3px 0 0; padding:3px; max-height:260px; overflow:auto; border:1px solid #b0c6da; border-radius:9px; background:#fff; box-shadow:0 10px 28px #14324c24}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-sector li {display:flex; flex-wrap:wrap; gap:4px 10px; justify-content:space-between; align-items:center; min-height:42px; padding:6px 10px; border-radius:6px; cursor:pointer; font-size:14px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-sector li:hover, :is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-sector li[aria-selected="true"] {background:#eaf4ff}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-location-privacy {font-size:13px; color:#405d75}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-location-privacy summary {text-decoration:underline; cursor:pointer; width:fit-content}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-submit {display:grid; gap:8px; padding:12px; border:1px solid var(--checkout-border); background:#f4f8fd; border-radius:12px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-submit small {text-align:center}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-form-back {justify-self:center}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .web-order-submit {width:100%; min-height:46px; max-width:none; display:block; background:#095daa; color:white; border:0; border-radius:11px; padding:10px 12px; font:inherit; font-weight:750; cursor:pointer}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .web-order-submit:disabled {opacity:.62; cursor:not-allowed}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .web-order-error {color:#9f203a; margin:0}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-compact-quantity {display:none}
.checkout-shell .checkout-summary-toggle {display:none}
@media (max-width: 850px) {
  #mobileCommerce .checkout-shell .checkout-grid--checkout .checkout-summary-heading {display:flex; align-items:center; justify-content:space-between; gap:4px 6px}
  #mobileCommerce .checkout-shell .checkout-summary-toggle {display:inline-flex; align-items:center; justify-content:flex-end; flex-shrink:0; gap:3px; min-height:44px; padding:4px 0 4px 4px; border:0; border-radius:6px; background:transparent; color:#075a9f; font:inherit; font-size:13px; font-weight:700; text-align:right; cursor:pointer}
  #mobileCommerce .checkout-shell .checkout-summary-toggle svg {width:14px; height:14px; flex:none; transform:rotate(90deg)}
  #mobileCommerce .checkout-shell .checkout-summary-toggle[aria-expanded=true] svg {transform:rotate(-90deg)}
  #mobileCommerce .checkout-shell .checkout-summary[data-summary-expanded=false] {gap:7px}
  #mobileCommerce .checkout-shell .checkout-summary[data-summary-expanded=false] :is(.checkout-subtotal,.checkout-payment,.commerce-item-brand,.commerce-item-price) {display:none}
  #mobileCommerce .checkout-shell .checkout-summary[data-summary-expanded=false] .checkout-summary-items .commerce-item {padding-top:8px}
  #mobileCommerce .checkout-shell .checkout-summary[data-summary-expanded=false] .checkout-totals {gap:4px}
  #mobileCommerce .checkout-shell .checkout-summary[data-summary-expanded=false] .checkout-totals .checkout-total {padding-top:7px}
  #mobileCommerce .checkout-shell .commerce-item {--cart-photo-size:88px; grid-template-columns:var(--cart-photo-size) minmax(0,1fr); column-gap:10px}
  #mobileCommerce .checkout-shell .commerce-photo {grid-row:span 2}
  #mobileCommerce .checkout-shell .checkout-summary-items .commerce-item {--cart-photo-size:76px; grid-template-columns:var(--cart-photo-size) minmax(0,1fr)}
  #mobileCommerce .checkout-shell .checkout-summary-items .commerce-photo {grid-row:auto}
  #mobileCommerce .checkout-summary-items .commerce-item .commerce-item-actions {display:none}
  #mobileCommerce .checkout-summary-items .commerce-item .checkout-compact-quantity {display:block}
  #mobileCommerce .checkout-summary {gap:11px}
  :is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-grid {grid-template-columns:minmax(0,1fr); gap:12px}
  :is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-grid--cart {grid-template-areas:"items" "summary"}
  :is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-grid--checkout {grid-template-areas:"summary" "details"}
  :is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-contact-fields {grid-template-columns:minmax(0,1fr)}
  :is(#desktopCommerce, #mobileCommerce) .checkout-shell .web-order-form input:not([type=checkbox]):not([type=radio]), :is(#desktopCommerce, #mobileCommerce) .checkout-shell .web-order-form select {font-size:16px}
}
@media (max-width: 380px) {
  #mobileCommerce .checkout-shell .commerce-item {--cart-photo-size:76px}
  #mobileCommerce .checkout-shell .checkout-summary-items .commerce-item {--cart-photo-size:68px}
}

#mobileCommerce .checkout-shell {padding-bottom: max(98px, calc(76px + env(safe-area-inset-bottom)))}

:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-whatsapp {display:inline-flex; flex-wrap:wrap; align-items:center; gap:6px; width:fit-content; min-height:44px; padding:6px 10px; margin-top:3px; border:1px solid #b4dcca; border-radius:9px; background:#eaf7ef; color:#155238; font-weight:750; text-decoration:none}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-whatsapp:focus-visible {outline:3px solid #0473be; outline-offset:2px}
:is(#desktopCommerce, #mobileCommerce) .checkout-shell .checkout-whatsapp span {white-space:nowrap}
`;
