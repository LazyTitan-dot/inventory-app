// The catalog keeps its navigation and filter sidebar. Reserve the photographic
// category rail for small screens, where the sidebar is in a sheet.
export const shoppingStyles = `
#desktopCatalogPage .catalog-intro{padding-block:16px;margin-bottom:20px}
#desktopCatalogPage .intro-row{margin-top:8px}
#desktopCatalogPage .intro-row h2{font-size:26px;margin:0;overflow-wrap:anywhere}
#desktopCatalogPage .filter-cat{gap:4px}
#desktopCatalogPage .filter-cat>span:first-child{overflow-wrap:anywhere}
.tv-product .pdp-toolbar{display:flex;position:relative;align-items:center;margin-bottom:10px;gap:4px}
.pdp-toolbar .pdp-back{margin-right:auto}
.pdp-toolbar :is(.pdp-share,.pdp-favorite){display:grid;place-items:center;min-width:44px;height:44px;color:var(--tv-ink);background:transparent;border:0;border-radius:50%}
.pdp-toolbar button:is(:hover,[aria-pressed=true]){color:var(--tv-blue)}
.pdp-toolbar .pdp-favorite[aria-pressed=true] svg{fill:currentColor}
.pdp-toolbar button:focus-visible,.tv-product .pdp-add:focus-visible{outline:3px solid #139ffe;outline-offset:2px}
.pdp-share-message{position:absolute;top:100%;right:0;z-index:3;background:var(--tv-navy);color:white;font-size:13px;padding:8px 12px;border-radius:10px}
.tv-product .tv-pdp-grid .pdp-info{min-width:0;overflow-wrap:anywhere}
.tv-identity .pdp-model{min-width:0;overflow-wrap:anywhere}
.tv-product .tv-identity img{max-height:26px;object-fit:contain;object-position:left center;margin:0;width:auto;max-width:94px}
.tv-product .iphone-identity img{max-width:82px}
.tv-pdp-grid .pdp-configuration{color:var(--tv-ink);font-weight:650;margin:0 0 10px;font-size:16px}
.tv-pdp-grid .tv-facts{flex-wrap:wrap;gap:5px}
.tv-pdp-grid .pdp-quantity{margin:16px 0 0;min-height:44px;padding:0}
.tv-pdp-grid .pdp-quantity .pdp-stepper button{min-width:42px;min-height:44px}
.tv-pdp-grid .variant-options{grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr))}
.tv-pdp-grid .tv-choices button{scroll-margin-block:115px 180px}
.tv-pdp-grid .tv-choices button span:not(.tv-mark){font-size:clamp(10px,1.03vw,14px);white-space:normal}
.tv-pdp-grid .tv-delivery{margin-top:12px}
.tv-pdp-grid .tv-delivery[open] summary svg:last-child,.pdp-measurements[open] summary svg:last-child{transform:rotate(90deg)}
.pdp-measurements{margin-top:16px;border-block:1px solid var(--tv-line);font-size:14px}
.pdp-measurements summary{display:flex;align-items:center;gap:12px;min-height:58px;padding:10px 0;cursor:pointer;list-style:none}
.pdp-measurements summary::-webkit-details-marker{display:none}
.pdp-measurements summary svg:first-child{color:var(--tv-blue)}
.pdp-measurements summary svg:last-child{margin-left:auto;width:15px}
.pdp-measurements small{display:block;font-size:13px;color:var(--tv-gray)}
.pdp-measurements p{margin:0 0 6px}
.pdp-measurements a{display:inline-flex;align-items:center;min-height:44px;color:#0755b4;text-underline-offset:3px}
.tv-product .pdp-description{max-width:75ch;margin:28px 0 12px;line-height:1.6}
.tv-product .pdp-description h3{margin:0 0 8px}
.tv-product .pdp-installation{color:var(--tv-gray);font-size:14px}
.tv-product .tv-buy{flex-wrap:wrap}
.tv-product .tv-buy .pdp-actions{min-width:185px}
.tv-product .pdp-mobile-bar .pdp-add:disabled{opacity:.6}
@media (max-width:830px) {
 .stage.only-phone.tv-product .pdp:has(.tv-pdp-grid){padding-top:0}
 .tv-product .pdp-toolbar{margin:0 0 6px}
 .tv-product .tv-pdp-grid{gap:14px}
 .tv-product .tv-identity img{max-height:21px;max-width:79px}
 .tv-product .tv-pdp-grid .tv-choices button span:not(.tv-mark){font-size:clamp(10px,2.88vw,13px)}
 .tv-product .tv-pdp-grid .tv-choices button .tv-mark{right:3px;top:4px}
 .tv-product .tv-pdp-grid .tv-choices button strong{font-size:clamp(20px,5.75vw,24px)}
 .tv-product .tv-pdp-grid .tv-choice{margin-top:10px}
 .tv-product .tv-pdp-grid .pdp-gallery-note{flex-basis:auto;margin-left:auto}
 .tv-product .tv-pdp-grid .pdp-configuration{margin-bottom:6px;font-size:14px}
 .tv-product .tv-pdp-grid .pdp-quantity{margin-top:10px}
 .stage.only-phone.tv-product .phone-screen > .pdp-mobile-bar{gap:8px;padding:8px 12px}
 .stage.only-phone.tv-product .phone-screen > .mobile-bottom{z-index:22}
 .tv-product .tv-pdp-grid .pdp-gallery-controls:has(.tv-measure-tab) .pdp-gallery-note{display:none}
 .stage.only-phone.tv-product .pdp-mobile-bar::after{content:"";position:absolute;inset:100% 0 auto;height:var(--dock-reserve);background:white;pointer-events:none}
 .tv-product .tv-pdp-grid .tv-metric-link{font-size:clamp(12px,3.35vw,14px);line-height:1.25}
 .stage.only-phone.tv-product .pdp-mobile-bar #mobileDetailPrice{font-size:clamp(16px,4.8vw,23px);line-height:1.25}
 .stage.only-phone.tv-product .pdp-mobile-bar small{font-size:11px}
 .stage.only-phone.tv-product .pdp-mobile-bar .pdp-add{min-height:48px;padding-inline:8px;gap:6px;min-width:0}
 .stage.only-phone.tv-product .phone-screen:has(> .pdp-mobile-bar:not([hidden])) > .phone-content{padding-bottom:calc(var(--dock-reserve) + 92px)}
 .tv-product :is(.pdp button,.pdp summary,.pdp input,.pdp a){scroll-margin-block:80px calc(var(--dock-reserve) + 92px)}
 .tv-product .pdp .tv-choices{scroll-margin-block:80px calc(var(--dock-reserve) + 92px)}
 .stage.only-phone .phone-screen>.mob-searchwrap[hidden]{display:none}
}
@media (max-width:365px) {
 .stage.only-phone.tv-product .tv-pdp-grid button.pdp-photo{height:clamp(164px,28dvh,205px)}
 .tv-product .tv-pdp-grid .tv-choices{gap:5px}
 .stage.only-phone.tv-product .pdp-mobile-bar .pdp-add svg{display:none}
 .tv-product .tv-identity{gap:7px}
 .tv-product .tv-identity img{max-width:68px}
}
/* Retain TV sizes and phone storage above the fixed checkout controls on short screens.
   The second Medidas shortcut remains next to the gallery photographs. */
@media (max-width:830px) and (max-height:780px) {
 .stage.only-phone.tv-product .tv-pdp-grid:has(.tv-sizes,.iphone-config) .pdp-photo{height:clamp(124px,calc(100dvh - 508px),235px)}
 .tv-product .tv-pdp-grid:has(.tv-sizes,.iphone-config){gap:8px}
 .tv-product :is(.tv-sizes,.iphone-config) .tv-choice-head{display:none}
 .iphone-ultra-product .iphone-option{padding:7px 10px}
 .tv-product .tv-pdp-grid :is(.tv-sizes,.iphone-config){margin-top:6px;padding-top:0}
}
`;
