export const checkoutStyles = `
.checkout-shell .co-root {--co-gap:18px; --co-inset:clamp(18px, 2vw, 27px); box-sizing:border-box; width:min(100% - 80px, 1170px); margin:0 auto; padding:14px 0 max(48px, env(safe-area-inset-bottom)); color:var(--ink); overflow-wrap:anywhere; line-height:1.45; font-size:15px;}
.checkout-shell .co-root * {box-sizing:border-box;}
.checkout-shell .co-root :where(h1, h2, p, ol, ul, fieldset, legend) {margin:0; padding:0;}
.checkout-shell .co-root :is(ol, ul) {list-style:none;}
.checkout-shell .co-root :where(button, input, select) {font:inherit; color:inherit;}
.checkout-shell .co-root :where(button) {display:inline-flex; align-items:center; justify-content:center; padding:0; border:0; background:none; cursor:pointer;}
.checkout-shell .co-root :is(button, select, input):focus-visible {outline:3px solid var(--blue); outline-offset:3px;}
.checkout-shell .co-root svg {flex:none;}
.checkout-shell .co-root :is(h1, h2, legend, .co-total strong) {font-family:Jakarta, Inter, sans-serif; font-weight:800; color:var(--ink); letter-spacing:-0.04em; line-height:1.25;}
.checkout-shell .co-root h1 {font-size:clamp(26px, 2.8vw, 35px); outline:none;}
.checkout-shell .co-root :where(h2, legend) {font-size:clamp(18px, 1.7vw, 21px);}
.checkout-shell .co-root .co-link {gap:6px; font-size:14px; font-weight:640; color:var(--blue); min-height:44px; letter-spacing:-0.015em; text-align:left;}
.checkout-shell .co-link:hover {text-decoration:underline; text-underline-offset:3px;}
.checkout-shell .co-root .co-back {margin-left:-5px;}
.checkout-shell .co-top {margin:6px 0 23px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;}
.checkout-shell .co-steps, .checkout-shell .co-steps li, .checkout-shell .co-steps li > * {display:flex; align-items:center;}
.checkout-shell .co-steps li > * {gap:9px; min-height:44px; font-weight:600; font-size:14px; color:var(--mut);}
.checkout-shell .co-steps span {width:27px; height:27px; display:grid; place-items:center; border-radius:50%; background:#e5edf7; color:var(--mut); font-size:13px; font-weight:700;}
.checkout-shell .co-reached span {background:var(--blue); color:white;}
.checkout-shell .co-steps .co-reached > * {color:var(--blue);}
.checkout-shell .co-steps li + li::before {content:''; display:block; width:clamp(25px, 3vw, 54px); height:2px; background:#d4dfef; margin:0 13px;}
.checkout-shell .co-steps li.co-reached::before {background:var(--blue);}
.checkout-shell .co-grid {display:grid; grid-template-columns:minmax(0, 1fr) clamp(365px, 34vw, 428px); gap:var(--co-gap) 30px; align-items:start;}
.checkout-shell .co-grid > *, .checkout-shell .co-content > * {min-width:0;}
.checkout-shell .co-content {display:grid; gap:var(--co-gap);}
.checkout-shell .co-panel {padding:var(--co-inset); border-radius:17px; border:1px solid var(--line); background:white; box-shadow:0 5px 19px #0c367305;}
.checkout-shell .co-success {display:flex; align-items:center; gap:13px; padding:10px 20px; border:1px solid #d0e4ff; background:#eaf3ff; color:#103f80; border-radius:13px;}
.checkout-shell .co-choice b, .checkout-shell .co-review-row b {font-size:15px; font-weight:680;}
.checkout-shell .co-choice small, .checkout-shell .co-review-row small {display:block; font-size:13px; line-height:1.45; margin-top:3px;}
.checkout-shell .co-success {gap:17px; padding:20px; border-color:#b5e8d6; color:#046347; background:#e9fbf3;}
.checkout-shell .co-success b {font-size:17px; font-weight:680;}
.checkout-shell .co-success p {margin-top:3px; font-size:14px;}
.checkout-shell .co-fields, .checkout-shell .co-choices {display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:15px 16px;}
.checkout-shell .co-fields {margin-top:17px;}
.checkout-shell .co-field {display:grid; gap:7px; align-content:start; font-size:14px; font-weight:590; min-width:0; letter-spacing:-0.015em;}
.checkout-shell .co-field small {color:var(--mut); font-size:13px; font-weight:450;}
.checkout-shell .co-address {grid-column:1/-1;}
.checkout-shell .co-field :is(input, select) {appearance:auto; width:100%; min-width:0; height:46px; font-size:15px; letter-spacing:-0.015em; font-weight:450; border:1px solid #bfccdc; border-radius:9px; padding:0 13px; color:var(--ink); background-color:white;}
.checkout-shell .co-field select {cursor:pointer; padding-inline:9px;}
.checkout-shell .co-field input::placeholder {color:#62748d; opacity:1;}
.checkout-shell .co-field :is(input, select):hover {border-color:#6d87aa;}
.checkout-shell .co-error {color:#b71f31; font-size:13px; font-weight:540;}
.checkout-shell .co-root fieldset {border:0; min-width:0;}
.checkout-shell .co-delivery {position:relative;}
.checkout-shell .co-root .co-delivery {margin-top:25px;}
.checkout-shell .co-root legend {float:left; width:100%; margin-bottom:15px;}
.checkout-shell .co-root legend + * {clear:both;}
.checkout-shell .co-choice {position:relative; cursor:pointer; display:flex; align-items:center; gap:12px; border-radius:11px; padding:14px 16px; border:1px solid #bfccdc; min-width:0;}
.checkout-shell .co-choice:hover {border-color:var(--blue);}
.checkout-shell .co-choice svg {color:var(--blue);}
.checkout-shell .co-choice:is([aria-pressed=true],:has(input:checked)) {background:var(--pale); color:#064dc6; border-color:var(--blue); box-shadow:inset 0 0 0 1px var(--blue);}
.checkout-shell .co-choice small, .checkout-shell .co-review-row small {color:var(--mut);}
.checkout-shell .co-pay .co-choice {padding-block:20px; gap:14px;}
.checkout-shell .co-pay .co-choice + .co-choice {margin-top:15px;}
.checkout-shell .co-root .co-conditions {display:flex; align-items:flex-start; gap:8px; font-size:13px; color:var(--mut); margin-top:14px;}
.checkout-shell .co-conditions svg {color:var(--blue); margin-top:1px;}
.checkout-shell .co-review h2 {padding-bottom:4px;}
.checkout-shell .co-review-row {display:flex; align-items:flex-start; padding:21px 0; gap:13px;}
.checkout-shell .co-review-row > svg {color:var(--blue); margin-top:1px;}
.checkout-shell .co-review-row + * {border-top:1px solid var(--line);}
.checkout-shell .co-review-row:last-child {padding-bottom:2px;}
.checkout-shell .co-review-row p {margin:4px 0 0; font-size:15px;}
.checkout-shell .co-review-row .co-link {flex-shrink:0; margin:-9px 0 0 auto;}
.checkout-shell .co-root .co-next {width:100%; gap:10px; color:white; background:var(--blue); min-height:53px; padding:11px 14px; border-radius:11px; font-size:16px; font-weight:670; letter-spacing:-0.02em;}
.checkout-shell .co-root .co-next:hover:not(:disabled) {background:#0046be;}
.checkout-shell .co-aside {display:grid; gap:var(--co-gap); grid-template-columns:minmax(0, 1fr);}
.checkout-shell .co-root .co-expand {margin-top:-14px;}
.checkout-shell .co-expand[aria-expanded='true'] svg {transform:rotate(180deg);}
.checkout-shell .co-summary {box-shadow:0 6px 26px #08224808;}
.checkout-shell .co-summary h2 {display:flex; align-items:baseline; justify-content:space-between; gap:12px; flex-wrap:wrap;}
.checkout-shell .co-summary h2 span {font:520 14px/1.4 Inter, sans-serif; letter-spacing:-0.01em; color:var(--mut);}
.checkout-shell .co-summary .co-lines {margin:19px 0; border-block:1px solid var(--line);}
.checkout-shell .co-lines li {display:flex; gap:13px; padding:17px 0;}
.checkout-shell .co-lines li + li {border-top:1px solid var(--line);}
.checkout-shell .co-thumb {flex:none; width:69px; height:69px; overflow:hidden; align-self:center; border-radius:9px; padding:5px; background:#f2f6fb; display:grid; place-items:center; position:relative;}
.checkout-shell .co-item {flex:1; min-width:0;}
.checkout-shell .co-item > span {display:block; color:var(--blue); font-size:12px; font-weight:640;}
.checkout-shell .co-item b {display:block; font-weight:670; font-size:14px; line-height:1.32; margin:3px 0;}
.checkout-shell .co-item small, .checkout-shell .co-item .co-line-price span, .checkout-shell .co-total small {color:var(--mut); font-size:12.5px; font-weight:460; display:block;}
.checkout-shell .co-item .co-line-price, .checkout-shell .co-total, .checkout-shell .co-cost {display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:3px 8px;}
.checkout-shell .co-item .co-line-price {margin-top:7px;}
.checkout-shell .co-item .co-line-price b {margin:0;}
.checkout-shell .co-cost {font-size:14px; color:var(--mut); margin-top:12px;}
.checkout-shell .co-cost b {color:var(--ink); font-weight:610;}
.checkout-shell .co-cost .co-green {color:#007350;}
.checkout-shell .co-total {margin-top:20px; padding-top:18px; border-top:1px solid var(--line); font-weight:670; font-size:15px;}
.checkout-shell .co-total small {margin-top:2px;}
.checkout-shell .co-total strong {font-size:clamp(20px, 1.8vw, 24px);}
.checkout-shell .co-root .co-disclosure {margin-top:12px; color:var(--mut); font-size:13px;}
@media (max-width: 1060px) {
.checkout-shell .co-root {width:calc(100% - 44px);}
.checkout-shell .co-grid {gap:var(--co-gap); grid-template-columns:minmax(0, 1fr) 345px;}
}
@media (max-width: 830px) {
.checkout-shell .co-root {width:min(100% - 36px, 700px); --co-gap:15px;}
.checkout-shell .co-grid {grid-template-columns:minmax(0, 1fr);}
.checkout-shell .co-top {margin-bottom:15px;}
.checkout-shell .co-field :is(input, select) {font-size:16px;}
}
@media (max-width: 640px) {
.checkout-shell .co-root {width:calc(100% - 28px); padding-top:3px; --co-inset:16px; --co-gap:13px;}
.checkout-shell .co-top {display:block; margin-top:7px; margin-bottom:10px;}
.checkout-shell .co-top .co-steps {margin-top:8px;}
.checkout-shell .co-steps li + li {flex:1;}
.checkout-shell .co-steps li + li::before {width:auto; min-width:10px; flex:1; margin:0 8px;}
.checkout-shell .co-steps li > * {font-size:13px; gap:6px;}
.checkout-shell .co-steps span {width:23px; height:23px; font-size:12px;}
.checkout-shell .co-panel {border-radius:14px;}
.checkout-shell .co-root .co-link {font-size:13px;}
.checkout-shell .co-success {gap:13px; padding:16px;}
.checkout-shell .co-success b {font-size:16px;}
.checkout-shell .co-success p {font-size:13px;}
.checkout-shell .co-fields {grid-template-columns:minmax(0, 1fr); gap:13px;}
.checkout-shell .co-field {gap:6px; font-size:13px;}
.checkout-shell .co-field :is(input, select) {height:45px; padding-inline:10px;}
.checkout-shell .co-field select {padding-inline:6px;}
.checkout-shell .co-choices {gap:10px; grid-template-columns:1.15fr 1fr;}
.checkout-shell .co-choice {padding:13px 10px; gap:8px;}
.checkout-shell .co-choice b {font-size:14px;}
.checkout-shell .co-review-row {gap:9px; padding:18px 0;}
.checkout-shell .co-review-row > svg {width:18px;}
.checkout-shell .co-review-row p {font-size:14px;}
.checkout-shell .co-pay .co-choice {gap:11px; padding:16px 12px; align-items:flex-start;}
.checkout-shell .co-lines li {gap:10px;}
.checkout-shell .co-thumb {width:59px; height:59px;}
.checkout-shell .co-item small, .checkout-shell .co-item .co-line-price span {font-size:12px;}
.checkout-shell .co-cost {font-size:13px;}
.checkout-shell .co-root .co-next {min-height:50px; font-size:15px;}
}
@media (max-width: 370px) {
.checkout-shell .co-root {width:calc(100% - 22px); --co-inset:13px;}
.checkout-shell .co-steps li + li::before {margin-inline:5px; min-width:4px;}
.checkout-shell .co-steps li > * {font-size:12px; gap:4px;}
.checkout-shell .co-steps span {width:21px; height:21px;}
.checkout-shell .co-choices .co-choice > svg {display:none;}
.checkout-shell .co-item .co-line-price {align-items:flex-start; flex-direction:column;}
.checkout-shell .co-total {font-size:14px;}
.checkout-shell .co-total strong {font-size:18px;}
}

.checkout-shell .basket-empty {display:flex; align-items:center; flex-direction:column; text-align:center; padding:clamp(55px, 10vh, 105px) 0; gap:14px;}
.checkout-shell .basket-empty > span {display:grid; place-items:center; background:#e1edff; color:var(--blue); width:96px; height:96px; border-radius:50%; margin-bottom:8px;}
.checkout-shell .basket-empty p {font-size:16px; color:var(--mut); max-width:390px;}
.checkout-shell .basket-empty .co-next {margin-top:10px; min-width:200px;}
.checkout-shell .basket-empty .co-link {min-height:44px;}
.checkout-shell .co-root.basket {max-width:1170px; padding:33px 0 14px; overflow-wrap:anywhere;}
.checkout-shell .basket .co-top {margin-bottom:24px;}
.checkout-shell .basket-layout {display:grid; grid-template-columns:minmax(0, 1fr) clamp(352px, 33%, 400px); gap:24px; align-items:start;}
.checkout-shell .basket-list {display:grid; grid-template-columns:minmax(0, 1fr); gap:15px;}
.checkout-shell .basket-line, .checkout-shell .basket-summary {background:white; border:1px solid var(--line); border-radius:17px; padding:23px; box-shadow:0 5px 19px #0c367305;}
.checkout-shell .basket-line {display:grid; grid-template-columns:108px minmax(0, 1fr) auto; gap:16px 20px;}
.checkout-shell .basket-pic {grid-row:1/3; display:block; height:133px; align-self:center; background:var(--bg); border-radius:12px; padding:10px;}
.checkout-shell .basket-info > span {display:block; font-weight:650; font-size:13px; color:var(--blue);}
.checkout-shell .basket-info h2 {font-size:19px; letter-spacing:-0.035em; font-weight:750; margin:5px 0;}
.checkout-shell .basket-info h2 button {font:inherit; text-align:left;}
.checkout-shell .basket-info h2 button:hover {color:var(--blue);}
.checkout-shell .basket-info p, .checkout-shell .basket-price > span, .checkout-shell .basket-info small {font-size:14px; color:var(--mut);}
.checkout-shell .basket-info small {display:block; margin-top:4px; font-size:12px; color:#04675a; font-weight:560;}
.checkout-shell .basket-price {text-align:right; white-space:nowrap;}
.checkout-shell .basket-price b, .checkout-shell .basket-total strong {display:block; font-family:Jakarta, Inter, sans-serif; font-size:20px; font-weight:800; letter-spacing:-0.04em;}
.checkout-shell .basket-price > span {display:block; font-size:13px; margin-top:5px;}
.checkout-shell .basket-edit, .checkout-shell .basket-step, .checkout-shell .basket-edit button, .checkout-shell .basket-ship, .checkout-shell .basket-pair {display:flex; align-items:center;}
.checkout-shell .basket-edit {grid-column:2/-1; align-self:end; gap:20px;}
.checkout-shell .basket-edit button {min-height:44px; justify-content:center; gap:7px; color:var(--mut); font-weight:580; font-size:14px;}
.checkout-shell .basket-step {border-radius:10px; box-shadow:inset 0 0 0 1px #cddaea;}
.checkout-shell .basket-step button {width:43px; color:var(--blue); border-radius:10px;}
.checkout-shell .basket-step button:disabled {color:#9daec4;}
.checkout-shell .basket-step button:hover:not(:disabled) {background:var(--pale);}
.checkout-shell .basket-step output {min-width:24px; text-align:center; font-weight:650;}
.checkout-shell .basket-fav[aria-pressed='true'], .checkout-shell .basket-fav:hover {color:var(--blue);}
.checkout-shell .basket-remove:hover, .checkout-shell .basket .basket-alert {color:#b51f38;}
.checkout-shell .basket-summary {padding:25px; box-shadow:0 6px 26px #08224808;}
.checkout-shell .basket-summary h2 {font-size:22px; margin-bottom:21px;}
.checkout-shell .basket-pair {justify-content:space-between; gap:7px; flex-wrap:wrap;}
.checkout-shell .basket-pair > span {color:var(--mut); font-size:15px;}
.checkout-shell .basket-ship {margin:20px 0; padding:17px 0; width:100%; text-align:left; gap:12px; border-block:1px solid var(--line); font-size:14px;}
.checkout-shell .basket-ship svg {color:var(--blue);}
.checkout-shell .basket-summary small {display:block; font-weight:450; font-size:13px; color:var(--mut); margin-top:4px;}
.checkout-shell .basket-total > span {color:var(--ink); font-weight:670;}
.checkout-shell .basket-total strong {font-size:22px;}
.checkout-shell .basket-summary .co-next {width:100%; height:52px; margin-top:23px; font-size:16px;}
.checkout-shell .basket-summary .co-link {width:100%; height:46px; margin:5px 0;}
.checkout-shell .basket-summary .basket-alert {margin-top:16px; font-size:14px;}
@media (max-width: 1080px) {
.checkout-shell .basket-layout {gap:17px;}
.checkout-shell .basket-line {padding:17px; gap:13px; grid-template-columns:108px minmax(0, 1fr);}
.checkout-shell .basket-pic {height:111px;}
.checkout-shell .basket-price {grid-column:2; text-align:left; display:flex; gap:4px 9px; align-items:baseline; flex-wrap:wrap;}
.checkout-shell .basket-edit {grid-column:1/-1;}
.checkout-shell .basket-price > span {margin:0;}
}
@media (max-width: 830px) {
.checkout-shell .co-root.basket {max-width:690px;}
.checkout-shell .basket-layout {grid-template-columns:minmax(0, 1fr);}
}
@media (max-width: 600px) {
.checkout-shell .co-root.basket {padding:21px 0 12px;}
.checkout-shell .basket-empty h1, .checkout-shell .basket .co-top h1 {font-size:27px;}
.checkout-shell .basket .co-top {margin-bottom:17px; gap:12px;}
.checkout-shell .basket-line, .checkout-shell .basket-summary {border-radius:14px; padding:15px;}
.checkout-shell .basket-line {grid-template-columns:88px minmax(0, 1fr); gap:9px 13px;}
.checkout-shell .basket-pic {height:96px; padding:6px;}
.checkout-shell .basket-info h2 {font-size:16px; margin:3px 0;}
.checkout-shell .basket-info > span, .checkout-shell .basket-price > span {font-size:12px;}
.checkout-shell .basket-info p {font-size:13px;}
.checkout-shell .basket-price b {font-size:17px;}
.checkout-shell .basket-edit {gap:6px; justify-content:space-between; margin-top:5px;}
.checkout-shell .basket-edit button {font-size:12.5px; gap:4px;}
.checkout-shell .basket-step button {width:40px;}
.checkout-shell .basket-step output {min-width:20px;}
.checkout-shell .basket-list {gap:12px;}
.checkout-shell .basket-summary {padding:19px 17px;}
.checkout-shell .basket-summary h2 {font-size:20px; margin-bottom:17px;}
.checkout-shell .basket-ship {margin:16px 0; gap:10px; padding:15px 0;}
.checkout-shell .basket-pair > span {font-size:14px;}
.checkout-shell .basket-total strong {font-size:20px;}
.checkout-shell .basket-summary .co-next {margin-top:18px;}
}
@media (max-width: 380px) {
.checkout-shell .basket-line {grid-template-columns:76px minmax(0, 1fr); padding:13px;}
.checkout-shell .basket-pic {height:85px;}
.checkout-shell .basket-edit .basket-fav {font-size:0; gap:0; width:44px; margin-left:auto;}
.checkout-shell .basket-summary {padding:17px 13px;}
.checkout-shell .basket-total strong {font-size:18px;}
}

.checkout-shell .checkout-sector {display:grid; gap:6px; position:relative; min-width:0}
.checkout-shell .checkout-sector ul:not([hidden]) {z-index:3; display:block; list-style:none; position:absolute; top:100%; inset-inline:0; margin:3px 0 0; padding:3px; max-height:260px; overflow:auto; border:1px solid #b0c6da; border-radius:9px; background:#fff; box-shadow:0 10px 28px #14324c24}
.checkout-shell .checkout-sector li {display:flex; flex-wrap:wrap; gap:4px 10px; justify-content:space-between; align-items:center; min-height:42px; padding:6px 10px; border-radius:6px; cursor:pointer; font-size:14px}
.checkout-shell .checkout-sector li:hover, .checkout-shell .checkout-sector li[aria-selected="true"] {background:#eaf4ff}
.checkout-shell .co-root .checkout-whatsapp {display:inline-flex; flex-wrap:wrap; align-items:center; gap:6px; width:fit-content; min-height:44px; padding:6px 10px; margin-top:3px; border:1px solid #b4dcca; border-radius:9px; background:#eaf7ef; color:#155238; font-weight:750; text-decoration:none}
.checkout-shell .checkout-whatsapp:focus-visible {outline:3px solid #0473be; outline-offset:2px}
.checkout-shell .checkout-whatsapp span {white-space:nowrap}

.checkout-shell .co-root {font-family:Inter,system-ui,sans-serif; letter-spacing:-.017em; text-align:left; color-scheme:light}
.checkout-shell .co-root .co-top > span {font-weight:550; font-size:15px; color:var(--mut)}
.checkout-shell .basket .co-top {display:flex; justify-content:flex-start; gap:15px}
.checkout-shell .basket .co-top > span {padding:6px 11px; border-radius:20px; background:#e5efff; color:var(--blue); font-size:14px}
.checkout-shell .basket-list {margin:0; padding:0}
.checkout-shell .co-root .commerce-photo {overflow:hidden; position:relative; place-items:center; padding:5px; border:0; width:108px; height:108px; align-self:center; background:var(--bg)}
.checkout-shell .co-root .commerce-photo img {display:block; width:100%; height:100%; object-fit:contain; transform-origin:center}
.checkout-shell .co-root .co-thumb {width:86px; height:86px}
.checkout-shell .co-root .co-line-price {display:flex; align-items:baseline; justify-content:space-between; gap:4px 8px; flex-wrap:wrap}
.checkout-shell .co-root .basket-empty .co-next {width:auto}
.checkout-shell .co-root .basket-info h2 {font-weight:750}
.checkout-shell .co-root .basket-info h2 button {display:inline-flex; min-width:24px; min-height:24px; max-width:100%; text-align:left; font:inherit; letter-spacing:inherit}
.checkout-shell .co-root .basket-price {white-space:normal; overflow-wrap:normal}
.checkout-shell .co-root .basket-price b {white-space:nowrap}
.checkout-shell .co-root .co-green {color:#007350}
.checkout-shell .co-root button:disabled {cursor:default}
.checkout-shell .co-root button:disabled:not([data-commerce-qty]) {opacity:.6}
.checkout-shell .co-root .co-choices .co-choice {justify-content:flex-start; text-align:left}
.checkout-shell .co-choice::after {box-sizing:border-box; content:''; margin-left:auto; flex:none; width:18px; height:18px; border-radius:50%; border:1px solid #8995a7}
.checkout-shell .co-choice[aria-pressed=true]::after {border:5px solid var(--blue); background:#fff}
.checkout-shell .co-pay .co-choice {margin-top:16px}
.checkout-shell .co-pay .co-choice::after {display:none}
.checkout-shell .co-pay input[type=radio] {appearance:auto; accent-color:var(--blue); flex:none; margin:1px 0 0 auto; width:20px; height:20px; cursor:pointer}
.checkout-shell .co-pay .co-choice:has(:focus-visible) {outline:3px solid var(--blue); outline-offset:3px}
.checkout-shell .co-root .checkout-gps {background:var(--blue); color:white; min-height:44px; padding:10px 16px; gap:8px; border-radius:10px; font-size:14px; font-weight:650; letter-spacing:-.015em}
.checkout-shell .co-root .checkout-gps:hover:not(:disabled) {background:#0046be}
@media (max-width:540px) {
  .checkout-shell .co-root .checkout-gps {width:100%}
}
.checkout-shell .co-root .co-locator {display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; margin-top:18px; color:var(--mut); font-size:14px; gap:10px}
.checkout-shell .co-root .co-locator + .co-fields {margin-top:14px}
.checkout-shell .co-root .co-review-row > div {min-width:0}
.checkout-shell .co-root .checkout-submit {display:grid; justify-items:center; gap:10px; text-align:center}
.checkout-shell .co-root .checkout-submit small {font-size:13px; color:var(--mut)}
.checkout-shell .co-root .checkout-submit .co-error {background:#fff1f3; padding:14px; border-radius:10px; font-size:14px}
.checkout-shell .checkout-payment {text-align:center; color:var(--mut); line-height:1.5; font-size:13px; border-top:1px solid var(--line); margin-top:10px; padding-top:16px}
.checkout-shell .co-summary .checkout-payment {margin-top:20px}
.checkout-shell .checkout-payment .checkout-whatsapp {margin-top:10px}
.checkout-shell .checkout-payment > small {display:block; margin-top:6px; font-size:12px}
.checkout-shell .co-panel .checkout-reference {margin:12px 0; color:var(--blue); font:600 15px/1.4 monospace; user-select:all}
.checkout-shell .checkout-message .checkout-whatsapp {margin-top:16px}
.checkout-shell .co-root .checkout-summary-toggle {display:none}
.checkout-shell .co-root .checkout-summary-toggle[data-more=true] {display:inline-flex}
.checkout-shell .co-root .co-summary[data-summary-expanded=false] .co-lines li:nth-child(n+3) {display:none}
.checkout-shell .co-root .co-item .basket-edit {display:flex; flex-wrap:wrap; gap:4px 12px; margin-top:10px}
.checkout-shell .co-root .co-item .basket-edit button {min-height:40px; font-size:13px}
.checkout-shell .co-root .co-item .basket-step button {width:38px}
.checkout-shell .co-root .co-item .basket-step output {font-size:14px; min-width:18px}
@media (min-width:831px) and (max-width:1020px) {
  .checkout-shell .co-root .co-choice {padding:13px 10px; gap:7px}
  .checkout-shell .co-root .co-choices .co-choice svg {display:none}
  .checkout-shell .co-root .co-fields {grid-template-columns:minmax(0,1fr)}
  .checkout-shell .basket-edit {gap:10px}
  .checkout-shell .basket-edit button {font-size:13px}
}
@media (max-width:830px) {
  .checkout-shell .co-root, .checkout-shell .co-root.basket {padding-bottom:max(100px, calc(84px + env(safe-area-inset-bottom)))}
  .checkout-shell .co-root .commerce-photo {width:88px; height:88px}
  .checkout-shell .co-root .co-thumb {width:76px; height:76px}
  .checkout-shell .co-root .co-aside:has(.commerce-summary) {display:contents}
  .checkout-shell .co-root .co-summary {order:-1}
  .checkout-shell .co-root .checkout-summary-toggle {display:inline-flex}
  .checkout-shell .co-root .co-summary[data-summary-expanded=false] :is(.checkout-payment p,.checkout-subtotal,.basket-edit) {display:none}
  .checkout-shell .co-summary[data-summary-expanded=false] .checkout-payment {margin-top:12px; padding-top:12px}
  .checkout-shell .co-summary[data-summary-expanded=false] .checkout-whatsapp {margin-top:0}
  .checkout-shell .co-root .co-lines {margin:10px 0}
  .checkout-shell .co-root .co-lines li {padding:11px 0}
  .checkout-shell .co-root .co-total {margin-top:12px; padding-top:13px}
  .checkout-shell .co-root .co-cost {margin-top:5px}
  .checkout-shell .co-root .basket-edit {flex-wrap:wrap}
}
@media (max-width:380px) {
  .checkout-shell .co-root .commerce-photo {width:76px; height:76px}
  .checkout-shell .co-root .co-thumb {width:68px; height:68px}
  .checkout-shell .co-root .basket-price b {font-size:16px}
  .checkout-shell .co-root .basket-total strong {font-size:18px}
}
`;
