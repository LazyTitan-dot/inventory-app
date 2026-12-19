export const samsungProductStyles = `
.pd{--tv-ink:var(--ink);--tv-navy:var(--deep);--tv-blue:var(--blue);--tv-gray:var(--mut);--tv-line:var(--line)}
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
.tv-ultra-lower :focus-visible{outline:3px solid #139ffe;outline-offset:3px}
.tv-ultra-icon{display:block;width:21px;height:21px;stroke:currentColor;stroke-width:1.8;fill:none;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
.tv-ultra-movie{overflow:hidden;border-radius:26px;background:var(--tv-navy);position:relative}
.tv-ultra-movie :is(video,img){display:block;width:100%;aspect-ratio:1440/700;max-height:570px;object-fit:contain;background:#000;margin:0}
.tv-ultra-movie .sl-samsung-toggle{position:absolute;bottom:16px;right:16px;z-index:1;width:44px;height:44px;padding:0;display:grid;place-items:center;border-radius:50%;color:#fff;background:#051938;border:1px solid #ffffffa3;box-shadow:0 2px 8px #061b3b40;cursor:pointer}
.tv-ultra-movie .sl-samsung-toggle span{display:grid;place-items:center;width:22px;height:22px;border:0;box-shadow:none;border-radius:0;background:none}
.tv-ultra-movie .sl-samsung-toggle svg{display:block;width:22px;height:22px;fill:currentColor}
.tv-ultra-lower .tv-ultra-eyebrow{margin:0;color:var(--tv-blue);font-size:12px;font-weight:800;letter-spacing:.17em}
.tv-ultra-lower :is(h3,h4){font-weight:800;line-height:1.15;letter-spacing:-.045em;text-wrap:balance;color:var(--tv-ink)}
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
@media(max-width:830px){
 .tv-ultra-movie{border-radius:18px}
 .tv-ultra-specs{display:block;padding:48px 0}
 .tv-ultra-spec-title{margin-bottom:20px}
 .tv-ultra-lower .tv-ultra-spec-title h3{margin-bottom:8px}
 .tv-ultra-lower .tv-ultra-spec-groups summary{font-size:16px;min-height:60px}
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
