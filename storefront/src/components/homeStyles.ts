// Shared with the lightweight first paint, before the full store has mounted.
export const campaignStyles = `
.visually-hidden {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}
.campaigns {margin-top:23px;display:grid;grid-template-columns:2.16fr 1fr;grid-template-rows:repeat(2, clamp(139px, 11.25vw, 162px));gap:14px;}
.hero-stage, .alt-hero {position:relative;border-radius:19px;overflow:hidden;isolation:isolate;display:block;}
.hero-stage {grid-row:1/3;min-width:0;touch-action:pan-y pinch-zoom;}
.spotlight, .spot-content {display:block;position:relative;height:100%;width:100%;}
.spotlight {color:white;background:linear-gradient(110deg, #083aa5, #055ced 52%, #00c1fe);}
.spot-content {isolation:isolate;animation:home-appear 0.27s ease-out;}
@keyframes home-appear {from {opacity:0.45;}
to {opacity:1;}
}
.hero-copy {position:absolute;left:4.9%;top:49%;transform:translateY(-50%);display:block;line-height:1.27;}
.eyebrow {text-transform:uppercase;font-size:clamp(12px, 1vw, 14px);letter-spacing:0.13em;font-weight:730;}
.hero-title, .hero-price, .alt-hero strong, .editorials strong {font-family:Jakarta, Inter, sans-serif;font-weight:800;letter-spacing:-0.045em;}
.hero-title {display:block;font-size:clamp(33px, 3.7vw, 52px);line-height:1.1;letter-spacing:-0.055em;margin:9px 0 11px;}
.hero-spec {font-size:clamp(15px, 1.3vw, 19px);font-weight:550;}
.hero-price {display:block;font-size:clamp(19px, 1.75vw, 25px);letter-spacing:-0.035em;margin-top:clamp(13px, 1.55vw, 23px);}
.hero-price small {font-family:Inter, sans-serif;font-size:14px;letter-spacing:0;font-weight:480;margin-right:8px;}
.light {background:white;color:#0449bb;display:inline-flex;align-items:center;gap:19px;height:46px;border-radius:10px;font-weight:700;font-size:15px;padding:0 20px;margin-top:19px;}
.tv-front {position:absolute;display:block;right:4.9%;top:54%;transform:translateY(-50%);width:48%;height:80%;filter:drop-shadow(0 24px 15px #00277e66);transition:transform 0.35s;}
.shapes {position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse 64% 95% at 88% 115%, #1efffa 0%, transparent 62%);}
.shapes i {position:absolute;top:-69%;bottom:-120%;border-radius:45%;width:89%;left:56%;border:3px solid #5ceafd;background:linear-gradient(140deg, #c2f8ff66, #35dafa00 51%, #fefefe44);transform:rotate(36deg);box-shadow:inset 0 40px 75px #8cffff26;}
.shapes i:nth-child(2) {left:49%;opacity:0.56;}
.shapes i:nth-child(3) {left:42%;opacity:0.3;}
.shapes i:nth-child(4) {left:35%;opacity:0.14;}
.burgundy {background:radial-gradient(ellipse 65% 110% at 72% 60%, #af425d, #59162c 43%, #270619 76%, #100913);}
.orb {display:grid;place-items:center;height:100%;aspect-ratio:1;position:absolute;left:74%;top:50%;transform:translate(-50%, -50%);border:1px solid #ffe0ea44;border-radius:50%;box-shadow:0 0 0 29px #ffb2cc12, 0 0 0 60px #ffb2cc0a, inset 0 0 44px #ffb2cc42;}
.orb img {width:63%;filter:drop-shadow(0 13px 18px #2c0017aa);}
.burgundy .light {background:var(--sky);color:#04204d;}
.hisense {color:#102839;background:#e6dfd1;}
.room-cover {position:absolute;right:0;inset-block:0;height:100%;width:75%;object-fit:cover;object-position:78% 53%;mask-image:linear-gradient(to right, transparent, #000 45%);}
.hisense .light {color:white;background:#0d2637;}
.hisense .hero-title, .ed-casa strong {font-family:Georgia, serif;font-weight:440;}
.hisense em, .ed-casa em {font-family:Fraunces, Georgia, serif;font-weight:400;}
.burgundy .hero-title, .hisense .hero-title {font-size:clamp(32px, 3.4vw, 45px);line-height:0.98;}
.burgundy .hero-price, .hisense .hero-price {margin-top:12px;}
.hero-dots {display:flex;position:absolute;bottom:0;left:50%;transform:translateX(-50%);color:white;}

.hero-dots button {flex:none;display:grid;place-items:center;height:34px;width:26px;}
.hero-dots span {width:7px;height:7px;background:currentColor;border-radius:10px;opacity:0.49;}
.hero-dots [aria-current='true'] span {width:21px;opacity:1;}
.alt-hero {min-width:0;display:flex;align-items:center;padding-left:6%;}
.alt-hero > img, .editorials img {position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2;transition:transform 0.4s;}
.alt-hero:after {content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(96deg, #210414 4%, #36041eef 34%, transparent 78%);}
.alt-hero.burgundy img {width:65%;left:auto;object-position:50% 0;}
.alt-hero.burgundy {background:#270417;color:white;}
.alt-hero.hisense:after {background:linear-gradient(93deg, #ffefdc 0%, #f5e9d8e6 34%, transparent 70%);}
.alt-hero.hisense > img {object-position:22% 43%;}
.alt-hero strong {font-size:clamp(20px, 1.75vw, 25px);line-height:1.14;}
.alt-hero small, .editorials b {display:flex;align-items:center;gap:7px;margin-top:16px;font-size:14px;font-weight:620;}
.hisense small {color:#034fc4;}
.quick-cats {display:flex;gap:clamp(8px, 1vw, 13px);margin-top:22px;}
.quick-cats :is(a,button) {min-width:0;flex:1;display:flex;justify-content:center;align-items:center;background:white;border:1px solid var(--line);gap:10px;height:61px;font-size:clamp(13px, 1vw, 14.5px);font-weight:600;border-radius:13px;}
.quick-cats span {color:var(--blue);}

.editorials {margin-top:42px;display:grid;grid-template-columns:1fr 1fr;gap:19px;}
.editorials a {border-radius:19px;position:relative;overflow:hidden;isolation:isolate;height:clamp(204px, 21.5vw, 320px);padding-left:6%;background:#e9e1d3;}
.editorials .ed-wine {background:#170512;color:white;}
.editorials .ed-casa img {mask-image:linear-gradient(to right, transparent, #000 56%);}
.editorials strong {display:block;font-size:clamp(28px, 3.15vw, 46px);line-height:1.02;margin:13px 0 20px;}
.editorials small {text-transform:uppercase;letter-spacing:0.18em;font-size:12px;font-weight:670;}
.brands {display:grid;grid-template-columns:repeat(6, minmax(0,1fr));gap:14px;}
.brands button {min-width:0;border:1px solid var(--line);border-radius:12px;background:white;font-weight:760;display:flex;align-items:center;justify-content:space-between;height:69px;padding:0 19px;font-size:18px;letter-spacing:-0.045em;}
.brands svg {color:var(--blue);}
.brand-mark {display:flex;align-items:center;justify-content:center;flex:1;min-width:0;height:54%;overflow:hidden;margin-right:6px;}
.brand-mark img {height:100%;max-width:100%;object-fit:contain;}
/* The official Midea PNG includes a white margin around the mark. */
.brand-mark img[src$="/midea.png"] {transform:scale(2.2);}
@media (hover:hover) {.quick-cats :is(a,button):hover, .brands button:hover {border-color:#b5cdef;box-shadow:0 7px 20px #0b38950b;}
.quick-cats :is(a,button):hover, .brands button:hover {color:var(--blue);}
.alt-hero:hover img, .editorials a:hover img {transform:scale(1.04);}
.spotlight:hover .tv-front {transform:translateY(-51%) scale(1.024);}
}
@media (max-width:1140px) {.quick-cats a:not(:last-child):nth-child(7) {display:none;}
.brands {grid-template-columns:repeat(3, minmax(0,1fr));}
}
@media (max-width:975px) {.quick-cats a:not(:last-child):nth-child(6) {display:none;}
.campaigns {grid-template-columns:1.95fr 1fr;gap:12px;}
.hero-dots button {flex:none;height:29px;width:24px;}
}
@media (max-width:860px) {.quick-cats a:not(:last-child):nth-child(5) {display:none;}
.quick-cats :is(a,button) {min-width:0;height:54px;}
.hero-title {font-size:30px;}
.orb {height:86%;}
.light {font-size:14px;height:42px;}
.tv-front {right:3%;width:47%;}
}
@media (max-width:830px) {.campaigns {margin-top:14px;display:block;}
.hero-stage {height:clamp(238px, 50vw, 295px);border-radius:15px;}
.quick-cats {margin-top:18px;gap:4px;}
.quick-cats :is(a,button) {min-width:0;flex-direction:column;background:none;border:0;height:auto;gap:6px;font-size:clamp(10.6px, 3vw, 13px);}
.quick-cats span {display:grid;place-items:center;height:clamp(45px, 13vw, 56px);aspect-ratio:1;background:#e5efff;border-radius:16px;}
.alt-hero {display:none;}
.hero-copy {left:4.75%;top:47%;}
.hero-title {font-size:clamp(24px, 7vw, 39px);margin:6px 0 9px;}
.eyebrow {font-size:clamp(9px, 2.64vw, 12px);letter-spacing:0.12em;}
.hero-spec {font-size:clamp(13px, 3.5vw, 16px);}
.hero-price {font-size:clamp(16px, 4.44vw, 22px);margin-top:14px;}
.hero-price small {display:block;font-size:12px;margin-bottom:2px;}
.light {font-size:clamp(12px, 3.3vw, 14px);height:41px;padding:0 12px;margin-top:12px;gap:6px;border-radius:8px;}
.tv-front {top:58%;width:50%;right:3.3%;height:69%;}
.shapes i {left:64%;width:113%;top:-33%;bottom:-82%;}
.shapes i:nth-child(2) {left:54%;}
.shapes i:nth-child(3) {left:44%;}
.shapes i:nth-child(4) {left:34%;}
.hero-dots button {flex:none;height:28px;width:24px;}
.hero-dots span {width:6px;height:6px;}
.hero-dots [aria-current='true'] span {width:18px;}
.burgundy .hero-title, .hisense .hero-title {font-size:clamp(25px, 6.85vw, 38px);line-height:1.02;}
.orb {height:90%;left:75%;}
.hisense .room-cover {mask-image:linear-gradient(to right, transparent, #000 44%);object-position:77% 50%;}
.hisense .hero-spec {font-size:12px;}
.shelf {margin-top:25px;}
.editorials {grid-template-columns:1fr;gap:13px;margin-top:26px;}
.editorials a {height:clamp(192px, 52vw, 275px);border-radius:14px;}
.editorials strong {font-size:clamp(28px, 7vw, 38px);}
.editorials small {font-size:10px;}
.brands {grid-template-columns:1fr 1fr;gap:9px;}
.brands button {min-width:0;height:52px;padding:0 15px;font-size:15px;}
}
@media (max-width:374px) {.orb {height:76%;left:77%;}
.hero-title {font-size:23px;}
.hero-copy {left:4%;}
.tv-front {width:48%;right:2%;}
.quick-cats span svg {width:23px;}
}
@media (min-width:831px) and (max-width:850px) {.alt-hero strong {font-size:18px;}
.alt-hero small {font-size:13px;}
.alt-hero.hisense > img {object-position:10% 46%;}
}
:is(.campaigns,.quick-cats,.editorials,.shelf,.home-shop-shortcuts) a {text-decoration:none;}
.campaigns.single {grid-template-columns:1fr;}
.alt-hero:only-of-type {grid-row:1/3;}
.alt-copy {position:relative;width:50%;}
.alt-copy strong,.hero-copy.custom-copy :is(.hero-title,.hero-spec) {display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;}
.alt-copy strong {max-width:9ch;}
.burgundy .hero-copy:not(.custom-copy) .hero-title {max-width:9ch;text-wrap:balance;}
.tv-front {display:flex;align-items:center;justify-content:center;container-type:size;}
.alt-hero.samsung {background:linear-gradient(113deg,#083aa5,#055ced 56%,#00c1fe);color:#fff;}
.alt-hero.samsung:after {background:radial-gradient(ellipse 65% 80% at 90% 115%,#1efffa,transparent 70%);}
.alt-hero.samsung .tv-front {width:49%;height:92%;top:53%;right:4%;}
.alt-hero.custom {background:#0b2855;color:white;}
.alt-hero.custom:after {background:linear-gradient(95deg,#0b2855 10%,#0b2855e0 44%,transparent);}
.alt-hero.custom > img {width:72%;left:auto;object-fit:contain;}
.alt-hero.custom strong {max-width:none;-webkit-line-clamp:3;}
.campaign-cover {position:absolute;right:0;inset-block:0;height:100%;width:56%;object-fit:contain;mask-image:linear-gradient(to right,transparent,#000 30%);}
.campaign-cover[src="/editorial/hero.png"] {mask-image:linear-gradient(to right,transparent 6%,#000 35%);}
.hero-copy.custom-copy {width:48%;}
.hero-copy.custom-copy .hero-title {font-size:clamp(24px,2.8vw,39px);line-height:1.12;}
.hero-copy.custom-copy .hero-spec {font-size:clamp(13px,1.1vw,16px);}
.hero-copy.custom-copy .hero-price {margin-top:9px;}
.hero-copy.custom-copy .light {margin-top:14px;}
.spotlight:focus-visible,.hero-dots button:focus-visible {outline:3px solid currentColor;outline-offset:-4px;}
.hero-dots {left:43%;max-width:96%;overflow:auto;scrollbar-width:none;}
.hisense + .hero-dots {color:var(--ink);}
.hero-dots button {width:34px;height:36px;border-radius:8px;}
.hero-dots span {box-shadow:0 0 1px #1226467a;}
.quick-cats :is(a,button) {overflow-wrap:anywhere;text-align:center;}
.editorials a {display:flex;align-items:center;}
.editorials a:only-child {grid-column:1/-1;}
.brands button {overflow-wrap:anywhere;}
.section-head {display:flex;align-items:center;gap:12px;margin:29px 0 17px;}
.home-link {margin-left:auto;display:inline-flex;align-items:center;justify-content:center;gap:5px;color:#034fc4;font-size:15px;font-weight:630;}
@media(max-width:1050px) {
  .quick-cats :is(a,button) {gap:6px;font-size:12px;}
  .quick-cats span svg {width:23px;}
  .alt-hero small {font-size:13px;gap:4px;}
}
@media(max-width:830px) {
  .section-head {gap:7px;margin:25px 0 14px;}
  .section-head h2 {font-size:22px;}
  .home-link {font-size:13px;gap:4px;}
  .hero-dots {left:50%;}
  .hero-dots button {height:30px;width:31px;}
  .hero-copy.custom-copy .hero-title {font-size:clamp(18px,5.2vw,30px);-webkit-line-clamp:3;}
  .hero-copy.custom-copy .hero-spec {font-size:12px;}
  .hero-copy.custom-copy .light {margin-top:9px;}
  .quick-cats :is(a,button) {font-size:clamp(10.6px,3vw,13px);}
  .quick-cats span svg {width:26px;}
}
@media(max-width:374px) {
  .quick-cats span svg {width:23px;}
  .quick-cats :is(a,button) {font-size:clamp(9.7px,3vw,11px);}
  .hero-copy.custom-copy {width:50%;}
}
@media(prefers-reduced-motion:reduce) {
  .spot-content {animation:none;}
  .campaigns *, .editorials img {transition:none;transform-origin:center;}
}
`;

export const homeStyles = `
.astra-home {min-height:100%;color:var(--ink);background:var(--bg);}
.shelf-filter {position:relative;display:flex;align-items:center;justify-content:center;gap:4px;min-width:32px;height:32px;color:var(--mut);border-radius:9px;font-size:13px;}
.shelf-filter::before,.section-head .home-link::before {position:absolute;content:"";inset:-5px 0;}
.section-head .home-link {position:relative;}
.shelf-filter[aria-expanded=true] {color:var(--blue);background:#dceafe;}
.shelf-filter span {padding-right:8px;}
.home-featured-filters {display:flex;gap:7px;flex-wrap:wrap;margin:0 0 14px;}
.home-featured-filters button {min-height:40px;padding:4px 14px;border:1px solid var(--line);border-radius:10px;background:white;font-weight:600;font-size:14px;}
.home-featured-filters button[aria-pressed=true]{border-color:var(--blue);color:var(--blue);background:#e9f2ff;}
.featured-more {display:none;min-height:44px;margin:12px auto 0;align-items:center;justify-content:center;}
.featured-more[aria-expanded=true] svg {transform:rotate(180deg);}
@media(min-width:1141px) {
  .featured-preview .astra-featured > :nth-child(n+6) {display:none;}
  .astra-featured:has(> :nth-child(6)) ~ .featured-more {display:flex;}
}
@media(min-width:861px) and (max-width:1140px), (max-width:740px) {
  .featured-preview .astra-featured > :nth-child(n+5) {display:none;}
  .astra-featured:has(> :nth-child(5)) ~ .featured-more {display:flex;}
}
@media(min-width:741px) and (max-width:860px) {
  .featured-preview .astra-featured > :nth-child(n+4) {display:none;}
  .astra-featured:has(> :nth-child(4)) ~ .featured-more {display:flex;}
}
.home-cart-announcement:empty {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);}
.home-cart-announcement:not(:empty) {position:fixed;z-index:30;inset:auto 22px 22px auto;max-width:min(380px,100vw - 44px);padding:12px 15px;border-radius:12px;background:var(--deep);color:white;font-size:14px;box-shadow:0 6px 20px #081b3d33;pointer-events:none;}
.home-shop-shortcuts {display:flex;align-items:stretch;gap:14px;margin:32px 0;}
.home-shop-shortcuts a {display:flex;align-items:center;gap:15px;flex:1;background:var(--pale);border-radius:15px;padding:18px;}
.home-shop-shortcuts svg {color:var(--blue);}
.shortcut-copy {display:grid;flex:1;gap:4px;}
.shortcut-copy small {color:var(--mut);}
.shipping-banner {display:flex;align-items:center;justify-content:space-between;gap:14px;padding:28px 4%;margin:32px 0;border-radius:19px;overflow:hidden;background:#fff;}
.shipping-copy>span {color:var(--blue);letter-spacing:.14em;font-size:12px;font-weight:700;}
.shipping-copy h2 {margin:9px 0 14px;text-wrap:balance;}
.shipping-copy small {color:var(--mut);display:block;margin-top:5px;}
.shipping-fleet {width:50%;height:auto;}
.shipping-banner button {display:flex;align-items:center;gap:6px;color:var(--blue);font-weight:680;margin-top:14px;min-height:44px;}
.home-footer {background:#001d46;color:white;padding:32px 0;}
.home-contact,.foot-groups :is(button,summary),.footer-whatsapp {display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;}
.footer-whatsapp {text-decoration:none;color:var(--sky);font-size:14px;font-weight:650;}
.foot-groups {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(18px,3.5vw,65px);margin:20px 0 24px;}
.foot-groups :is(summary,button) {list-style:none;cursor:pointer;font-size:14px;font-weight:650;width:100%;}
.foot-groups summary::-webkit-details-marker {display:none;}
.foot-groups details[open]>summary svg {transform:rotate(90deg);}
.foot-groups .foot-info summary,.foot-groups button,.home-footer p {font-size:13px;color:#d1e2f6;font-weight:450;}
.foot-groups p {padding:0 8px 10px 0;}
.home-footer .astra-wrap>p {border-top:1px solid #ffffff26;padding-top:22px;}
.home-footer :is(summary,button,a):hover {color:var(--sky);}
@media(max-width:830px) {
  .shelf-filter span {display:none;}
  .home-cart-announcement:not(:empty) {right:14px;bottom:calc(85px + var(--safe));max-width:calc(100vw - 28px);}
  .home-shop-shortcuts {flex-direction:column;gap:8px;margin:26px 0;}
  .home-shop-shortcuts a {padding:12px 14px;}
  .shipping-banner {flex-direction:column;padding:22px 6%;margin:24px 0;}
  .shipping-fleet {width:100%;}
  .home-footer {padding:18px 0 calc(92px + var(--safe));}
  .home-contact {flex-wrap:wrap;}
  .home-contact img {width:116px;height:auto;}
  .foot-groups {grid-template-columns:1fr;gap:0;}
  .foot-groups>details {border-bottom:1px solid #ffffff26;}
  .foot-groups .foot-info,.foot-groups button {padding-left:12px;}
}
@media(max-width:374px) {
  .section-head h2 {font-size:20px;}
  .section-head .home-link {font-size:12px;}
  .home-contact {flex-direction:column;align-items:start;gap:0;}
}
`;
