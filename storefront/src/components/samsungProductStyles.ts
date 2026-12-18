export const samsungProductStyles = `
@media(min-width:831px){.stage.tv-product .mainbar{padding-inline:max(28px,calc((100% - 1224px) / 2))}}
.tv-product .pdp:has(.tv-pdp-grid){max-width:1280px;margin-inline:auto;width:100%;box-sizing:border-box}
.tv-pdp-grid{gap:clamp(22px,4vw,66px);grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)}
.tv-pdp-grid .pdp-info{padding:12px 0 0}
.tv-pdp-grid .pdp-photo{background:#f4f7fb}
.tv-pdp-grid .pdp-title{font-size:clamp(24px,2.5vw,43px);line-height:1.1;letter-spacing:-.035em;margin:12px 0 8px;color:#071c3a}
.tv-identity{display:flex;gap:10px;align-items:center;flex-wrap:wrap;color:#082851}
.tv-identity img{width:93px;height:21px;object-fit:contain}
.tv-identity .pdp-stock{margin-inline-start:auto;white-space:nowrap}
.tv-facts{margin:5px 0 22px;color:#314968;font-size:14px}
.tv-choice{padding-top:16px;border-top:1px solid #d5e2f2}
.tv-choice-head{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:44px}
.tv-choice-head button,.tv-metric-link{color:#0755b4;border:none;background:none;font-weight:700;cursor:pointer;min-height:44px}
.tv-choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.tv-choices button{position:relative;display:grid;gap:4px;place-items:center;min-height:76px;padding:7px 2px;border:1px solid #bdcfe6;border-radius:13px;color:#061b42;background:white;cursor:pointer;font:inherit}
.tv-choices button strong{font-size:clamp(19px,2vw,27px);line-height:1}
.tv-choices button span{font-size:clamp(10px,1.2vw,14px);white-space:nowrap}
.tv-choices button[aria-pressed=true]{background:#edf6ff;border-color:#0062da;box-shadow:inset 0 0 0 1px #0062da;color:#064fae}
.tv-choices button .tv-mark{position:absolute;inset:5px 5px auto auto;font-weight:800;font-size:12px}
.tv-metric-link{text-align:left;padding:0;font-size:12px}
.tv-buy{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:clamp(8px,2vw,22px);margin:10px 0 12px}
.tv-buy .pdp-price{margin:0;font-size:clamp(22px,2.3vw,35px);letter-spacing:-.025em;white-space:nowrap}
.tv-buy .pdp-tax{margin:2px 0 0}
.tv-buy .pdp-actions{margin:0}
.tv-buy .pdp-add{background:#0459c8;color:#fff;min-height:48px}
.tv-buy .pdp-add:disabled{opacity:.6}
.tv-delivery{padding:10px 13px;border-radius:13px;background:#eef5fc;color:#102d50;margin:12px 0 0}
.tv-delivery summary{cursor:pointer;font-size:13px;font-weight:700;line-height:1.4}
.tv-delivery p{font-size:13px;line-height:1.5;margin:8px 0}
.tv-pdp-grid .pdp-gallery-controls{flex-wrap:wrap}
.tv-measure-tab{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:59px;padding:0 18px;border:1px solid var(--tv-line);border-radius:12px;color:var(--tv-ink);background:#fff;cursor:pointer;font:inherit;font-size:14px;font-weight:750;white-space:nowrap}
.tv-measure-tab .tv-ultra-icon{width:21px;height:21px}
.tv-measure-tab[aria-pressed=true]{border-color:var(--tv-blue);box-shadow:inset 0 0 0 1px var(--tv-blue);background:#f3f8ff;color:var(--tv-blue)}
.tv-measurements{text-align:left;min-width:0}
.tv-blueprint{padding:10px;color:#fff;border-radius:19px;background:radial-gradient(circle,#a6daff38 1px,transparent 1px) 0 0/17px 17px,linear-gradient(135deg,#061e46,#113d80 70%,#071d42)}
.tv-blueprint svg{width:100%;height:auto;display:block}
.tv-measure-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 8px 4px;font-size:12px}
.tv-measure-footer button{color:#fff;background:#0a2f65;border:1px solid #95c5f1;border-radius:25px;min-height:42px;padding:4px 12px;cursor:pointer;font:inherit;font-weight:700;white-space:nowrap}
.tv-fit{margin-top:8px;background:#eff6fe;color:#102d50;border-radius:12px;padding:12px;font-size:13px}
.tv-fit p{margin:0 0 7px}
.tv-fit label{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0}
.tv-fit input{max-width:110px;min-height:42px;border:1px solid #9eb9da;border-radius:8px;padding:5px 8px;font:inherit;font-size:16px}
.tv-fit small{display:block;color:#365474}
.tv-pdp-grid button:focus-visible,.tv-pdp-grid input:focus-visible,.tv-pdp-grid summary:focus-visible{outline:2px solid #0062da;outline-offset:3px}
.tv-product .mob-searchwrap .search input{font-size:16px}
.tv-product .mobile-head [data-mobile-search-toggle]{display:none}
.tv-product .pdp-mobile-bar .tv-mobile-size{font-size:11px;font-weight:650;display:block;white-space:nowrap}
@media(max-width:830px){
 .tv-product .pdp:has(.tv-pdp-grid){padding-inline:12px}
 .tv-product .tv-pdp-grid{gap:12px}
 .tv-product .tv-pdp-grid .pdp-info{padding-top:4px}
 .tv-pdp-grid .tv-choices button{min-height:68px}
 .tv-pdp-grid .tv-choices button span{font-size:clamp(10px,3.2vw,14px)}
 .tv-pdp-grid .tv-facts{margin-bottom:12px}
 .tv-pdp-grid .tv-buy{display:none}
 .tv-product .pdp-mobile-bar{gap:6px}
 .tv-product .pdp-mobile-bar .pdp-add{white-space:nowrap;padding-inline:9px}
 #conceptToast[data-tv-toast]{bottom:calc(157px + env(safe-area-inset-bottom,0px));max-width:calc(100vw - 24px)}
}


/* Ultra demo design tokens, deliberately scoped to this product. */
@font-face{font-family:Manrope;font-weight:200 800;font-display:swap;src:url(/fonts/manrope-ultra.woff2) format("woff2")}
.stage.tv-product{--tv-ink:#061b3b;--tv-navy:#051938;--tv-blue:#065fd9;--tv-gray:#51647d;--tv-line:#dce5f0;--tv-edge:clamp(18px,4.9vw,32px)}
.tv-product :is(.mainbar,.mobile-head,.pdp:has(.tv-pdp-grid),.pdp-mobile-bar){font-family:Manrope,-apple-system,BlinkMacSystemFont,sans-serif}
.tv-product :is(.mainbar,.mobile-head){background:var(--tv-navy)}
.tv-ultra-icon{display:block;width:21px;height:21px;stroke:currentColor;stroke-width:1.8;fill:none;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
.tv-product .tv-ultra-head-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-shrink:0;flex-wrap:nowrap}
.tv-product .tv-ultra-head-actions button{display:grid;place-items:center;width:44px;height:44px;min-width:44px;flex:none;padding:0;border:0;border-radius:50%;background:none;color:white;position:relative;cursor:pointer}
.tv-product .tv-ultra-head-actions button:hover,.tv-product .tv-ultra-head-actions button[aria-pressed=true]{color:#2bd6fa}
.tv-product .tv-ultra-head-actions button[aria-pressed=true] svg{fill:#2bd6fa}
.tv-ultra-head-actions .tv-ultra-icon{width:23px;height:23px}
.tv-ultra-cart-count{position:absolute;right:0;top:2px;border-radius:12px;background:#2bd6fa;color:var(--tv-ink);min-width:18px;padding:1px 3px;font-size:11px;font-weight:800}
.tv-product .pdp:has(.tv-pdp-grid){max-width:1294px;padding-inline:var(--tv-edge);color:var(--tv-ink);font-size:15px;font-weight:500;line-height:1.5}
.tv-pdp-grid{grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:clamp(28px,5vw,78px)}
.tv-pdp-grid .pdp-title{font-size:clamp(28px,2.65vw,37px);letter-spacing:-.045em;line-height:1.15;font-weight:800;margin:8px 0 12px;color:var(--tv-ink);text-wrap:balance}
.tv-identity{gap:14px;color:var(--tv-gray);font-size:14px;font-weight:650;flex-wrap:nowrap}
.tv-identity img{width:94px;height:auto;margin-left:-4px}
.tv-identity .pdp-stock{display:inline-flex;align-items:center;gap:6px;color:#007651;font-size:13px;font-weight:750}
.tv-identity .pdp-stock.no{color:#a63830}
.tv-identity .pdp-stock i{width:7px;height:7px}
.tv-pdp-grid .tv-facts{display:flex;align-items:center;gap:7px;margin:0;color:var(--tv-gray);font-size:14px}
.tv-facts svg{width:18px;color:var(--tv-blue)}
.tv-facts i{width:3px;height:3px;border-radius:50%;background:#72869b;margin-inline:3px}
.tv-choice{border-color:var(--tv-line);margin-top:27px;padding-top:15px}
.tv-choice-head h3{font-size:19px;line-height:1.15;letter-spacing:-.045em;font-weight:800;margin:0}
.tv-choice-head button,.tv-metric-link{display:inline-flex;align-items:center;justify-content:center;gap:6px;color:var(--tv-blue);font-size:14px;font-family:inherit;font-weight:750;padding:0}
.tv-choice-head svg,.tv-metric-link svg{width:18px}
.tv-choices{gap:10px;margin:8px 0 4px}
.tv-choices button{display:flex;justify-content:center;flex-direction:column;align-items:center;gap:1px;padding:16px 4px;border:1px solid #cbd7e5;border-radius:15px;min-width:0;min-height:auto;font-variant-numeric:tabular-nums;color:var(--tv-ink)}
.tv-choices button strong{font-size:26px;letter-spacing:-.055em;line-height:1.35;font-weight:800}
.tv-choices button span{font-size:14px;font-weight:650;letter-spacing:-.02em;color:var(--tv-gray)}
.tv-choices button[aria-pressed=true]{color:#0756cb;background:#eef6ff;border-color:#0968e6;box-shadow:inset 0 0 0 1px #0968e6}
.tv-choices button[aria-pressed=true] span{color:#064cb4}
.tv-choices button .tv-mark{inset:8px 8px auto auto}
.tv-mark svg{width:16px;height:16px;padding:2px;stroke-width:3;border-radius:50%;color:white;background:var(--tv-blue)}
.tv-metric-link{color:var(--tv-gray);font-size:13px;font-weight:650;text-align:left;gap:7px}
.tv-metric-link svg:first-child{color:#2773be}
.tv-metric-link svg:last-child,.tv-delivery svg:last-child{width:15px}
.tv-buy{display:flex;justify-content:space-between;gap:16px;margin:0;padding:19px 0 24px}
.tv-buy .pdp-price,.tv-product #mobileDetailPrice{font-size:clamp(23px,2.15vw,30px);font-weight:800;line-height:1.25;letter-spacing:-.055em}
.tv-buy .pdp-tax{margin:0;font-size:13px;font-weight:550;color:var(--tv-gray)}
.tv-buy .pdp-actions{max-width:260px;flex:1}
.tv-buy .pdp-add,.tv-product .pdp-mobile-bar .pdp-add{background:#075fd5;border-radius:15px;min-height:56px;font-size:16px;letter-spacing:-.015em;font-weight:800;gap:10px;box-shadow:0 5px 12px #0747a317;color:white}
.tv-buy .pdp-add:hover,.tv-product .pdp-mobile-bar .pdp-add:hover{background:#034eaf}
.tv-delivery{margin:0;padding:0;background:#f3f7fb;border-radius:16px;color:var(--tv-ink)}
.tv-delivery summary{display:flex;align-items:center;gap:15px;padding:16px 18px;list-style:none;min-height:65px}
.tv-delivery summary::-webkit-details-marker{display:none}
.tv-delivery summary svg:first-child{width:24px;height:24px;color:#134c93}
.tv-delivery summary svg:last-child{margin-left:auto}
.tv-delivery summary b{font-size:14px;font-weight:750}
.tv-delivery summary small{display:block;color:var(--tv-gray);font-size:13px;font-weight:550}
.tv-delivery p{padding:0 18px 14px;margin:0;color:var(--tv-gray)}
.tv-pdp-lower:has(.tv-ultra-lower){padding-inline:0}
.tv-ultra-story{margin-top:32px}
.tv-ultra-movie{overflow:hidden;border-radius:26px;background:var(--tv-navy);position:relative}
.tv-ultra-movie :is(video,img){display:block;width:100%;aspect-ratio:1440/700;max-height:570px;object-fit:contain;background:#000;margin:0}
.tv-ultra-movie .sl-samsung-toggle{position:absolute;bottom:16px;right:16px;z-index:1;width:44px;height:44px;padding:0;display:grid;place-items:center;border-radius:50%;color:#fff;background:#051938;border:1px solid #ffffffa3;box-shadow:0 2px 8px #061b3b40;cursor:pointer}
.tv-ultra-movie .sl-samsung-toggle span{display:grid;place-items:center;width:22px;height:22px;border:0;box-shadow:none;border-radius:0;background:none}
.tv-ultra-movie .sl-samsung-toggle svg{display:block;width:22px;height:22px;fill:currentColor}
.tv-ultra-story-head{max-width:650px;margin:50px auto 36px;text-align:center}
.tv-ultra-lower .tv-ultra-eyebrow{margin:0;color:var(--tv-blue);font-size:12px;font-weight:800;letter-spacing:.17em}
.tv-ultra-lower :is(h3,h4){font-weight:800;line-height:1.15;letter-spacing:-.045em;text-wrap:balance;color:var(--tv-ink)}
.tv-ultra-lower .tv-ultra-story-head h3{font-size:clamp(28px,3.4vw,44px);margin:9px 0 18px}
.tv-ultra-features{display:grid;grid-template-columns:1fr 1fr;gap:24px}
.tv-ultra-features article{background:#f3f7fc;border-radius:24px;overflow:hidden}
.tv-ultra-art{display:flex;align-items:center;padding:28px 32px 0;font-size:38px;color:#0855cd;letter-spacing:-.07em;font-weight:800}
.tv-ultra-art svg{width:1.2em;height:1.2em;stroke-width:1.6}
.tv-ultra-features article>div:last-child{padding:12px 32px 36px}
.tv-ultra-lower .tv-ultra-features h4{font-size:clamp(22px,2vw,28px);margin:0 0 12px}
.tv-ultra-lower :is(.tv-ultra-features,.tv-ultra-story-head) p:not(.tv-ultra-eyebrow){color:var(--tv-gray);line-height:1.65;font-size:16px;margin:0}
.tv-ultra-specs{display:grid;grid-template-columns:1fr 1.35fr;gap:8%;padding:88px 0}
.tv-ultra-lower .tv-ultra-spec-title h3{font-size:clamp(25px,2.5vw,36px);margin:9px 0 18px}
.tv-ultra-lower :is(.tv-ultra-spec-title,.tv-ultra-spec-groups) p:not(.tv-ultra-eyebrow){font-size:14px;line-height:1.65;color:var(--tv-gray);margin:0}
.tv-ultra-spec-title a{color:inherit;text-underline-offset:2px}
.tv-ultra-lower .tv-ultra-spec-groups details{border:0;border-top:1px solid var(--tv-line);border-radius:0;background:none;margin:0;padding:0}
.tv-ultra-lower .tv-ultra-spec-groups details:last-child{border-bottom:1px solid var(--tv-line)}
.tv-ultra-lower .tv-ultra-spec-groups summary{display:flex;align-items:center;justify-content:space-between;gap:10px;list-style:none;font-size:17px;font-weight:750;min-height:70px;letter-spacing:-.02em;padding:0;cursor:pointer}
.tv-ultra-spec-groups summary::-webkit-details-marker{display:none}
.tv-ultra-spec-groups details[open] summary svg{transform:rotate(45deg)}
.tv-ultra-lower .tv-ultra-spec-groups dl{display:block;margin:0;padding:0 0 20px;font-size:14px}
.tv-ultra-lower .tv-ultra-spec-groups dl div{display:flex;justify-content:space-between;gap:15px;padding:10px 0;background:transparent;border:0}
.tv-ultra-lower .tv-ultra-spec-groups dt{color:var(--tv-gray);font-size:inherit;font-weight:500}
.tv-ultra-lower .tv-ultra-spec-groups dd{text-align:right;font-weight:700;font-size:inherit;margin:0}
.tv-ultra-lower .tv-ultra-spec-groups p{padding:0 0 18px}
.tv-ultra-lower :focus-visible,.tv-ultra-head-actions :focus-visible{outline:3px solid #139ffe;outline-offset:3px}
@media(max-width:830px){
 .stage.only-phone.tv-product .phone-screen > .mobile-head{display:flex;align-items:center;justify-content:space-between;padding-inline:var(--tv-edge)}
 .stage.only-phone.tv-product .mobile-head .brand{position:static;transform:none;margin-left:-7px;width:124px;height:54px}
 .stage.only-phone.tv-product .mobile-head .brand img{height:54px}
 .tv-product .tv-ultra-head-actions{gap:1px;margin-right:-8px}
 .tv-ultra-head-actions .tv-ultra-icon{width:21px;height:21px}
 .tv-product .tv-pdp-grid{grid-template-columns:minmax(0,1fr);gap:22px}
 .tv-product .tv-pdp-grid .pdp-info{padding-top:0}
 .tv-product .tv-pdp-grid .pdp-gallery-controls{gap:6px}
 .tv-product .tv-pdp-grid .pdp-thumb{width:clamp(39px,calc((100vw - 165px) / 4),66px);padding:6px}
 .tv-product .tv-pdp-grid .pdp-gallery-note{flex-basis:100%;margin:0}
 .tv-product .tv-measure-tab{height:clamp(44px,11.6vw,53px);padding:0 9px;font-size:12px;gap:5px}
 .tv-product .tv-measure-tab .tv-ultra-icon{width:17px;height:17px}
 .tv-pdp-grid .pdp-title{font-size:clamp(23px,6.7vw,35px);margin:4px 0 8px}
 .tv-identity{gap:10px;font-size:13px}
 .tv-identity img{width:83px}
 .tv-identity .pdp-stock{font-size:12px}
 .tv-pdp-grid .tv-facts{margin:0;font-size:13px}
 .tv-choice{margin-top:12px;padding-top:3px}
 .tv-choice-head h3{font-size:17px}
 .tv-choices{gap:8px;margin:4px 0 1px}
 .tv-pdp-grid .tv-choices button{padding:9px 4px;border-radius:13px;min-height:0}
 .tv-choices button strong{font-size:24px}
 .tv-pdp-grid .tv-choices button span{font-size:clamp(11px,3.35vw,14px)}
 .tv-choices button .tv-mark{inset:6px 6px auto auto}
 .tv-mark svg{width:14px;height:14px}
 .tv-delivery summary{padding:12px 15px;gap:12px}
 .tv-product .pdp-mobile-bar{gap:10px}
 .tv-product .pdp-mobile-bar #mobileDetailPrice{font-size:clamp(20px,5.8vw,26px)}
 .tv-product .pdp-mobile-bar .tv-mobile-size{letter-spacing:0;line-height:1.4}
 .tv-product .pdp-mobile-bar .pdp-add{font-size:clamp(14px,3.94vw,17px);min-height:55px;border-radius:14px;gap:8px}
 .tv-product .pdp-mobile-bar .pdp-add svg{width:20px}
 .tv-ultra-story-head{margin:32px auto 24px;text-align:left}
 .tv-ultra-lower .tv-ultra-story-head h3{margin-bottom:12px}
 .tv-ultra-lower :is(.tv-ultra-features,.tv-ultra-story-head) p:not(.tv-ultra-eyebrow){font-size:15px}
 .tv-ultra-movie,.tv-ultra-features article{border-radius:18px}
 .tv-ultra-features{gap:15px}
 .tv-ultra-art{padding:18px 22px 0;font-size:34px}
 .tv-ultra-features article>div:last-child{padding:5px 22px 24px}
 .tv-ultra-specs{display:block;padding:48px 0}
 .tv-ultra-spec-title{margin-bottom:20px}
 .tv-ultra-lower .tv-ultra-spec-title h3{margin-bottom:8px}
 .tv-ultra-lower .tv-ultra-spec-groups summary{font-size:16px;min-height:60px}
}
@media(max-width:640px){.tv-ultra-features{grid-template-columns:1fr}}
@media(max-width:365px){
 .tv-pdp-grid .pdp-title{font-size:22px}
 .tv-identity,.tv-pdp-grid .tv-facts{font-size:12px}
 .tv-identity img{width:76px}
 .tv-choices button strong{font-size:21px}
 .tv-pdp-grid .tv-choices button{padding:8px 2px}
 .tv-mark svg{width:12px;height:12px}
 .tv-product .pdp-mobile-bar .pdp-add{font-size:13.5px;gap:6px;min-height:51px;padding-inline:8px}
}

.tv-ultra-lower .tv-ultra-specs-compact{display:block;padding:55px 0 60px}
.tv-ultra-specs-compact .tv-ultra-spec-title{margin-bottom:16px}
.tv-ultra-lower .tv-ultra-specs-compact .tv-ultra-spec-title h3{font-size:clamp(28px,4vw,41px);line-height:1.1;letter-spacing:-.05em;margin:6px 0 10px}
.tv-ultra-lower .tv-ultra-specs-compact summary{min-height:52px;padding:14px 3px;font-size:15px;font-weight:800}
.tv-ultra-lower .tv-ultra-specs-compact summary svg{width:16px;height:16px;color:var(--tv-gray)}
.tv-ultra-specs-compact details[open] summary svg{transform:rotate(90deg)}
.tv-ultra-lower .tv-ultra-specs-compact dl{margin:0 0 8px;padding:0 15px;border-radius:10px;background:#f3f7fb}
.tv-ultra-lower .tv-ultra-specs-compact dl div{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);padding:11px 0;gap:10px;align-items:baseline}
.tv-ultra-lower .tv-ultra-specs-compact dl div+div{border-top:1px solid var(--tv-line)}
.tv-ultra-lower .tv-ultra-specs-compact dd{text-align:left;color:var(--tv-gray);font-weight:550;overflow-wrap:anywhere}
.tv-ultra-lower .tv-ultra-specs-compact dt{font-weight:750;color:var(--tv-ink)}
.tv-ultra-lower .tv-ultra-specs-compact .tv-ultra-spec-groups p{padding:0 8px 12px}
.tv-ultra-lower .tv-ultra-specs-compact .tv-ultra-spec-groups details:first-child{border-top:0}
@media(max-width:830px){.tv-ultra-lower .tv-ultra-specs-compact{padding:40px 0}.tv-ultra-lower .tv-ultra-specs-compact dl{padding-inline:12px}}
`;
