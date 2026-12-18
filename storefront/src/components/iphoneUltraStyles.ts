export const iphoneUltraStyles = `
.iphone-ultra-product .iphone-identity img{width:88px;margin:0;object-fit:contain}
.iphone-ultra-product .tv-facts{flex-wrap:wrap}
.iphone-ultra-product .pdp-photo>img{scale:1.23}
.iphone-ultra-product .iphone-option-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0 0 5px}
.iphone-ultra-product .iphone-option{padding:13px 14px;border:1px solid #0968e6;box-shadow:inset 0 0 0 1px #0968e6;border-radius:15px;background:#eef6ff;min-width:0}
.iphone-ultra-product .iphone-option small{display:block;color:#064cb4;font-weight:650;font-size:13px;margin-bottom:3px}
.iphone-ultra-product .iphone-option strong{display:flex;align-items:center;gap:9px;color:#0756cb;font-size:clamp(16px,1.6vw,24px);letter-spacing:-.045em;line-height:1.35;font-weight:800;white-space:nowrap}
.iphone-ultra-product .iphone-option strong i{width:14px;height:14px;background:#631b38;border-radius:50%;box-shadow:0 0 0 2px #fff,0 0 0 3px #c6a4b3;flex:none}
.iphone-ultra-product .iphone-sim{display:flex;gap:7px;align-items:center;margin:8px 0 0;color:var(--tv-gray);font-size:13px;font-weight:650}
.iphone-ultra-product .iphone-sim svg{width:17px;color:#2773be}
.iphone-ultra-product .iphone-mobile-tax{font-size:12px;line-height:1.2;color:var(--tv-gray);font-weight:550;letter-spacing:0;order:1}
.iphone-ultra-product #mobileDetailPrice{display:flex;flex-direction:column}
.iphone-ultra-product .tv-pdp-lower{padding-inline:0}
.iphone-editorial{color:var(--tv-ink);border-top:1px solid var(--tv-line);margin-top:30px;padding-top:32px}
.iphone-editorial .iphone-kicker{margin:0;color:var(--tv-blue);font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}
.iphone-editorial h3{font-size:clamp(28px,4vw,41px);letter-spacing:-.05em;line-height:1.1;font-weight:800;margin:6px 0 16px}
.iphone-editorial .iphone-screen{aspect-ratio:1440/700;max-height:570px;background:#000}
.iphone-editorial .iphone-screen video{width:100%;height:100%;object-fit:contain}
.iphone-editorial .iphone-screen button{position:absolute;z-index:1;width:44px;height:44px;display:grid;place-items:center;background:#051938;color:#fff;border:1px solid #ffffffa3;border-radius:50%;font-size:24px;line-height:1;cursor:pointer}
.iphone-editorial .iphone-carousel-prev,.iphone-editorial .iphone-carousel-next{top:50%;transform:translateY(-50%)}
.iphone-editorial .iphone-carousel-prev{left:12px}.iphone-editorial .iphone-carousel-next{right:12px}.iphone-editorial .iphone-carousel-play{right:16px;bottom:16px}
.iphone-editorial .iphone-video-error{position:absolute;top:12px;left:12px;padding:8px;background:#051938;color:#fff;border-radius:8px}
.iphone-editorial .iphone-video-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 25px}
.iphone-editorial .iphone-video-tabs button{min-height:44px;border:1px solid var(--tv-line);background:white;border-radius:10px;padding:6px 12px;color:var(--tv-ink);font:inherit;font-weight:750;cursor:pointer}
.iphone-editorial .iphone-video-tabs button[aria-pressed=true]{background:#ecf5ff;color:#0756af;border-color:#90bcef}
.iphone-editorial .iphone-features{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.iphone-editorial .iphone-features article{background:#f3f7fb;border-radius:15px;padding:17px}
.iphone-editorial .iphone-features b{font-size:20px;letter-spacing:-.03em}
.iphone-editorial .iphone-features p{margin:5px 0 0;color:var(--tv-gray);font-size:13px}
.iphone-editorial .iphone-specs{margin:55px 0 60px}
.iphone-editorial .iphone-specs details{margin:0;padding:0;background:transparent;border:0;border-bottom:1px solid var(--tv-line);border-radius:0}
.iphone-editorial .iphone-specs summary{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 3px;min-height:49px;font-weight:800;list-style:none;cursor:pointer}
.iphone-editorial .iphone-specs summary::-webkit-details-marker{display:none}
.iphone-editorial .iphone-specs details[open] summary svg{transform:rotate(45deg)}
.iphone-editorial .iphone-specs dl{margin:0 0 6px;background:#f3f7fb;padding:0 15px;border-radius:10px}
.iphone-editorial .iphone-specs dl div{display:grid;grid-template-columns:1fr 1.5fr;gap:10px;padding:11px 0}
.iphone-editorial .iphone-specs dl div+div{border-top:1px solid var(--tv-line)}
.iphone-editorial dt{font-weight:750}.iphone-editorial dd{margin:0;color:var(--tv-gray)}
.iphone-editorial :focus-visible{outline:3px solid #168cec;outline-offset:3px}
@media(max-width:830px){.iphone-ultra-product .iphone-identity img{width:73px}.iphone-ultra-product .tv-delivery{margin-top:14px}.iphone-editorial .iphone-specs{margin:40px 0}.iphone-ultra-product .iphone-mobile-tax{font-size:11px}}
@media(max-width:650px){.iphone-editorial .iphone-screen{aspect-ratio:16/10}.iphone-editorial .iphone-features{grid-template-columns:1fr;gap:7px}.iphone-editorial .iphone-features article{padding:12px 14px}.iphone-editorial .iphone-features b{font-size:17px}}
`;
