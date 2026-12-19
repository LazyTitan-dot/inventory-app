export const iphoneUltraStyles = `
.iphone-editorial{color:var(--tv-ink);border-top:1px solid var(--tv-line);margin-top:30px;padding-top:32px}
.iphone-editorial .iphone-kicker{margin:0;color:var(--tv-blue);font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}
.iphone-editorial h3{font-size:clamp(28px,4vw,41px);letter-spacing:-.05em;line-height:1.1;font-weight:800;margin:6px 0 16px}
.pd .iphone-editorial .pd-story img{
  box-sizing:border-box;aspect-ratio:90/55;padding:0 4%;object-fit:contain;object-position:bottom;
  background:linear-gradient(105deg,#100005,#42011e)
}
@media(max-width:1150px){
  .pd .iphone-editorial .pd-story img{padding:5% 8% 0 0;object-fit:cover;object-position:right top}
}
.iphone-editorial .iphone-screen{aspect-ratio:1440/700;max-height:570px;background:#000}
.iphone-editorial .iphone-screen video{width:100%;height:100%;object-fit:contain}
.iphone-editorial .iphone-screen button{position:absolute;z-index:1;width:44px;height:44px;display:grid;place-items:center;background:#051938;color:#fff;border:1px solid #ffffffa3;border-radius:50%;font-size:24px;line-height:1;cursor:pointer}
.iphone-editorial .iphone-carousel-prev,.iphone-editorial .iphone-carousel-next{top:50%;transform:translateY(-50%)}
.iphone-editorial .iphone-carousel-prev{left:12px}.iphone-editorial .iphone-carousel-next{right:12px}.iphone-editorial .iphone-carousel-play{right:16px;bottom:16px}
.iphone-editorial .iphone-video-error{position:absolute;top:12px;left:12px;padding:8px;background:#051938;color:#fff;border-radius:8px}
.iphone-editorial .iphone-video-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 25px}
.iphone-editorial .iphone-video-tabs button{min-height:44px;border:1px solid var(--tv-line);background:white;border-radius:10px;padding:6px 12px;color:var(--tv-ink);font:inherit;font-weight:750;cursor:pointer}
.iphone-editorial .iphone-video-tabs button[aria-pressed=true]{background:#ecf5ff;color:#0756af;border-color:#90bcef}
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
@media(max-width:650px){.iphone-editorial .iphone-screen{aspect-ratio:16/10}}
`;
