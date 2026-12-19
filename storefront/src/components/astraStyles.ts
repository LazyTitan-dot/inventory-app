import { productSearchStyles } from "./ProductSearchSuggestions";

export const astraStyles = productSearchStyles + `
:host {
  --blue: #0757de;
  --deep: #002154;
  --ink: #0b2143;
  --pale: #edf5ff;
  --line: #dce5f0;
  --mut: #526885;
  --sky: #71f1ff;
  --bg: #f5f8fc;
  --gutter: clamp(22px, 4.72vw, 82px);
  --safe: env(safe-area-inset-bottom, 0px);
  color: var(--ink);
  background: var(--bg);
  font:
    15px/1.4 Inter,
    system-ui,
    sans-serif;
  font-synthesis: none;
  -webkit-font-smoothing: antialiased;
  letter-spacing: -0.017em;
}
* {
  box-sizing: border-box;
}
body,
h1,
h2,
h3,
h4,
h5,
h6,
p,
button,
figure,
ul,
ol {
  margin: 0;
  padding: 0;
}
input,
textarea,
select,
button {
  font: inherit;
  letter-spacing: inherit;
  color: inherit;
}
button {
  background: none;
  border: none;
  cursor: pointer;
  touch-action: manipulation;
  text-align: inherit;
}
button:disabled {
  cursor: default;
}
button,
a,
label,
select,
input {
  -webkit-tap-highlight-color: transparent;
}
img,
svg {
  display: block;
}
svg {
  flex: none;
}
img {
  max-width: 100%;
  user-select: none;
}
ul,
ol {
  list-style: none;
}
h1,
h2,
h3,
h4 {
  font-family: Jakarta, Inter, sans-serif;
  letter-spacing: -0.045em;
  line-height: 1.22;
  font-weight: 800;
}
h2 {
  font-size: 28px;
}
h1 {
  font-size: 34px;
}
a {
  color: inherit;
}
:focus-visible {
  outline: 3px solid #08a3da;
  outline-offset: 3px;
}
::selection {
  background: #9aeeff;
  color: var(--deep);
}
.astra-wrap {
  width: min(1304px, 100% - var(--gutter) * 2);
  margin-inline: auto;
}
.mast {
  position: relative;
  background: linear-gradient(104deg, #001835, #002960 70%, #003884);
  z-index: 16;
  color: white;
}
.mast-bar,
.mast-actions,
.mast-actions button,
.desk-links .astra-wrap,
.desk-links button,
.dock button,
.searchbar,
.search-glass,
.mast .icon-btn {
  display: flex;
  align-items: center;
}
.mast-bar {
  height: 81px;
  justify-content: space-between;
  gap: clamp(23px, 3.75vw, 56px);
}
.logo {
  aspect-ratio: 768 / 340;
  max-height:100%;
  object-fit:contain;
  width: 150px;
}
.logo-link {
  flex: none;
}
.mast-actions {
  gap: 33px;
}
.mast-actions button {
  gap: 9px;
  font-weight: 600;
  min-height: 42px;
}
.mast-actions .head-cart {
  position: relative;
}
.head-cart b,
.dock b {
  padding: 0 5px;
  min-width: 19px;
  line-height: 19px;
  background: var(--sky);
  color: var(--deep);
  font-size: 12px;
  text-align: center;
  border-radius: 15px;
  font-weight: 750;
}
.headsearch {
  flex: 1;
  min-width: 0;
}
.searchbar {
  min-width: 0;
  position: relative;
  flex: 1;
  background: white;
  height: 46px;
  border-radius: 11px;
  color: var(--ink);
  padding: 0 6px 0 0;
  line-height: 1.25;
}
.searchbar:focus-within {
  box-shadow: 0 0 0 3px #51eaff88;
}
.search-glass {
  width: 47px;
  height: 100%;
  justify-content: center;
  color: var(--mut);
}
.search-submit {
  background: var(--blue);
  color: #fff;
  padding: 0 21px;
  height: 34px;
  border-radius: 7px;
  font-size: 14px;
  font-weight: 610;
}
.searchbar input {
  background: none;
  border: none;
  outline: none;
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0;
}
.searchbar input::placeholder {
  color: #5c708f;
}
.desk-links {
  background: #fff;
  box-shadow: 0 1px var(--line);
  color: var(--ink);
  font-size: 14px;
  font-weight: 560;
}
.desk-links .astra-wrap {
  gap: clamp(20px, 2.24vw, 36px);
  height: 49px;
}
.desk-links button {
  height: 100%;
  gap: 10px;
}
.desk-links button:first-child {
  font-weight: 660;
  gap: 11px;
}
.desk-links button:first-child:after {
  content: '';
  height: 19px;
  margin-left: 13px;
  width: 1px;
  background: var(--line);
}
.desk-links button:last-child {
  margin-left: auto;
  font-weight: 610;
  font-size: 13px;
  color: var(--blue);
}
.desk-links [aria-current] {
  color: var(--blue);
}
.dock,
.mob-only {
  display: none;
}
@media (max-width: 830px) {
  :host {
    --gutter: clamp(14px, 3.58vw, 22px);
  }
  .desk-links,
  .search-submit,
  .headsearch,
  .mast-actions button.hide-mob {
    display: none;
  }
  .mob-only,
  .headsearch.expanded {
    display: flex;
  }
  .mast-bar {
    flex-wrap: wrap;
    height: auto;
    min-height: 60px;
    column-gap: 5px;
    row-gap: 0;
  }
  .mast-bar > .icon-btn {
    margin-left: -10px;
    width: 38px;
  }
  .mast-bar > .logo-link {
    height: 59px;
  }
  .mast-actions {
    margin-left: auto;
    gap: 0;
    margin-right: -9px;
  }
  .mast-actions button {
    width: 43px;
    justify-content: center;
  }
  .head-cart b,
  .dock b {
    font-size: 10px;
    min-width: 16px;
    padding: 0 4px;
    position: absolute;
    top: 0;
    right: 0;
    line-height: 16px;
  }
  .logo {
    width: 116px;
  }
  .headsearch {
    order: 5;
    padding-bottom: 13px;
    flex-basis: 100%;
  }
  .searchbar {
    height: 41px;
    font-size: 14px;
  }
  .searchbar input {
    font-size: 16px;
  }
  .searchbar input::placeholder {
    font-size: 14px;
  }
  .dock {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    display: flex;
    height: calc(66px + var(--safe));
    padding: 0 6px var(--safe);
    background: white;
    z-index: 19;
    border-top: 1px solid var(--line);
    box-shadow: 0 -3px 16px #0e43730a;
  }
  .dock button {
    flex: 1;
    gap: 4px;
    flex-direction: column;
    justify-content: center;
    font-size: 11px;
    font-weight: 590;
    color: var(--mut);
  }
  .dock button span {
    position: relative;
  }
  .dock b {
    top: -5px;
    right: -10px;
    background: var(--blue);
    color: white;
    border: 1px solid white;
  }
  .dock [aria-current] {
    color: var(--blue);
    font-weight: 750;
  }
}
:host { display:block; color-scheme:light; --dock-reserve:0px; }
[hidden],:host([hidden]) {display:none!important}
.home-viewport,.shop-viewport {height:100%; overflow:auto; overscroll-behavior:contain; scroll-padding-block:10px 28px}
.home-body,.shop-body {min-height:100%;background:var(--bg);color:var(--ink);font:15px/1.4 Inter,system-ui,sans-serif;letter-spacing:-.017em}
.mast .logo-link {display:flex;align-items:center;justify-content:center}
.mast .icon-btn,.drawer-top button {display:flex;align-items:center;justify-content:center;width:44px;height:44px}
.mast .mob-only {display:none}
.mast-actions button,.dock button,.desk-links button {white-space:nowrap}
.mast button:hover {color:var(--sky)}
.mast .searchbar button:hover,.desk-links button:hover {color:var(--blue)}
.mast .searchbar .search-submit:hover {background:#003ba5;color:white}
.mast .searchbar input:focus {outline:none}
.mast .product-search-results {text-align:left}
.mast .product-search-results a[aria-selected=true] {box-shadow:inset 3px 0 var(--blue)}
.product-search-results img {width:38px;height:38px;object-fit:contain;background:white;border-radius:6px;flex:none}
.product-search-results a > span {flex:1}
.astra-drawer {background:white;color:var(--ink);margin:auto;max-height:min(86dvh,780px);width:min(430px,94vw);border:none;border-radius:20px;padding:0;overscroll-behavior:contain;box-shadow:0 20px 80px #001d4938;overflow:auto}
.astra-drawer::backdrop {background:#00142d75}
.drawer-top {position:sticky;top:0;background:white;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 12px 12px 22px;border-bottom:1px solid var(--line)}
.drawer-top h2 {font-size:22px}
.drawer-top button {border-radius:50%;background:var(--bg)}
.astra-drawer .drawer-links {padding:10px 16px 16px}
.drawer-links button {width:100%;display:flex;align-items:center;gap:14px;padding:12px 10px;min-height:50px;border-radius:10px;font-weight:600}
.drawer-links button:hover,.drawer-top button:hover {background:var(--pale);color:var(--blue)}
.drawer-links button svg:last-child {margin-left:auto;color:var(--mut)}
.drawer-copy {padding:10px 24px 28px;line-height:1.55}
.drawer-copy h3 {margin:16px 0 6px;font-size:16px}
.drawer-copy p {color:var(--mut)}
@media(max-width:1230px){.desk-links button:nth-child(7){display:none}.mast-actions {gap:20px}}
@media(max-width:1120px){.desk-links button:last-child{display:none}.desk-links button:nth-child(7){display:flex}.mast-actions button span{display:none}}
@media(max-width:970px){.desk-links button:nth-child(7){display:none}.desk-links .astra-wrap {gap:18px}}
@media(max-width:830px){
  :host{--dock-reserve:calc(66px + var(--safe))}
  .home-viewport,.shop-viewport {height:auto;overflow:visible}
  .home-body,.shop-body{min-height:100dvh}
  .mast .mob-only {display:flex}
  .mast .search-glass {width:43px}
  .mast-actions {gap:0}
  .mast-actions button {width:44px;min-height:44px}
  .searchbar {height:44px}
  .product-search-results a {font-size:12px;gap:5px}
  .product-search-results a strong {font-size:11px}
  .product-search-results img {width:30px;height:30px}
  .astra-drawer {margin:auto 0 0;width:100%;max-width:none;max-height:90dvh;border-radius:21px 21px 0 0;padding-bottom:var(--safe)}
}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
`;
