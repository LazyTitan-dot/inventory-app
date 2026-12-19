// Shared by the featured shelf, both catalog views and related products.
export const astraCardStyles = `
.astra-cards {
  display:grid;
  grid-template-columns:repeat(4,minmax(0,1fr));
  gap:16px;
  color:var(--ink);
  font:15px/1.4 Inter,system-ui,sans-serif;
  letter-spacing:-.017em;
}
.astra-featured { grid-template-columns:repeat(5,minmax(0,1fr)) }
.astra-card {
  position:relative;
  isolation:isolate;
  container-type:inline-size;
  display:flex;
  flex-direction:column;
  background:white;
  border:1px solid var(--line);
  border-radius:16px;
  cursor:pointer;
  transition:box-shadow .2s,border-color .2s;
}
.astra-card .ac-content {
  flex:1;
  min-width:0;
  padding-inline:16px;
  display:flex;
  flex-direction:column;
}
.astra-card .ac-photo {
  container-type:size;
  display:flex;
  align-items:center;
  justify-content:center;
  overflow:hidden;
  height:clamp(141px,11vw,158px);
  margin:0 7px;
  padding:14px 0;
  transition:transform .3s;
}
.astra-card .ac-photo > img {
  display:block;
  width:100%;
  height:100%;
  object-fit:contain;
}
.astra-card .ac-photo[data-air] > img { height:auto; width:min(100%,145cqh); aspect-ratio:1 }
/* The original catalog photos have wide grey margins. Frame only the two approved sources. */
.astra-card .ac-photo[data-framed="blue"] > img {
  width:min(100%,120cqh);
  height:auto;
  aspect-ratio:1200/1000;
  clip-path:inset(30.6% 37.2% 30.8% 37.3% round 2%);
}
.astra-card .ac-photo[data-framed="burgundy"] > img {
  width:min(100%,177.78cqh);
  height:auto;
  aspect-ratio:2048/1152;
  clip-path:inset(16.9% 35.8% 22.2% 35.8% round 1.4%);
}
.astra-cards:not(.astra-rows) .ac-photo:has(.screenTV) { padding-top:27px; padding-bottom:10px }
.astra-card .ac-info {
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  justify-content:space-between;
  gap:5px 4px;
  min-width:0;
  overflow-wrap:anywhere;
}
.astra-card .ac-brand { color:#0756ce; font-size:13px; font-weight:650; line-height:1.2 }
.astra-card .ac-title {
  margin:0;
  flex-basis:100%;
  color:var(--ink);
  font:720 clamp(15px,1.22vw,17px)/1.3 Jakarta,Inter,sans-serif;
  letter-spacing:-.036em;
}
.astra-card .ac-title a { cursor:pointer; color:inherit; text-decoration:none }
.astra-card .ac-title a::after { content:''; position:absolute; inset:0; border-radius:inherit }
.astra-card .ac-title a:focus-visible { outline:none }
.astra-card .ac-title a:focus-visible::after { outline:3px solid var(--blue); outline-offset:2px; border-radius:14px }
.astra-card .ac-detail { flex-basis:100%; font-size:13px; color:var(--mut) }
.astra-card .ac-note { display:flex; flex-wrap:wrap; gap:4px 9px; color:var(--mut); font-size:11px }
.astra-card .ac-stock {
  display:flex;
  align-items:center;
  gap:5px;
  font-weight:600;
  color:#007958;
  white-space:nowrap;
}
.astra-card .ac-stock[data-available="false"] { color:#8b5d12 }
.astra-card .ac-stock::before {
  content:'';
  width:6px;
  height:6px;
  border-radius:50%;
  background:currentColor;
}
.astra-cards:not(.astra-rows) .ac-note { order:-1 }
.astra-cards:not(.astra-rows) .ac-brand { order:-2 }
.astra-cards:not(.astra-rows) :is(.ac-warranty,.ac-cart,.ac-buy span) { display:none }
.astra-card .ac-favorite {
  position:absolute;
  top:3px;
  right:3px;
  display:grid;
  place-items:center;
  width:44px;
  height:44px;
  border:0;
  padding:0;
  border-radius:50%;
  background:#ffffffda;
  color:#486584;
  cursor:pointer;
}
.astra-card .ac-favorite[aria-pressed="true"] { color:#cb2450 }
.astra-card .ac-pay {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:2px;
  padding:13px 16px 16px;
}
.astra-grid .ac-pay { padding-inline:12px }
.astra-card .ac-pay .price {
  color:var(--ink);
  font:800 clamp(11.5px,8cqi,19px)/1.3 Jakarta,Inter,sans-serif;
  letter-spacing:-.045em;
}
.astra-grid .ac-pay .price { font-size:clamp(11.5px,8cqi,18px) }
.astra-card .ac-buy {
  position:relative;
  display:flex;
  flex:none;
  align-items:center;
  justify-content:center;
  gap:8px;
  border:0;
  padding:0;
  width:35px;
  height:35px;
  border-radius:10px;
  background:var(--blue);
  color:white;
  font:650 14px/1.15 Inter,sans-serif;
  letter-spacing:-.015em;
  cursor:pointer;
}
.astra-card .ac-buy::before { content:''; position:absolute; inset:-7px }
.astra-card .ac-buy:disabled { color:var(--mut); background:#edf2f7; cursor:default }
.astra-card:focus-visible,.astra-card button:focus-visible { outline:3px solid var(--blue); outline-offset:2px }
.astra-rows {
  grid-template-columns:minmax(0,1fr);
  gap:13px;
}
.astra-rows .astra-card { flex-direction:row; align-items:center; min-height:167px }
.astra-rows .ac-content {
  flex-direction:row;
  align-items:center;
  padding:16px 0 16px 22px;
  gap:clamp(17px,2vw,29px);
}
.astra-rows .ac-photo { margin:0; padding:4px; width:31%; max-width:205px; height:129px; flex:none }
.astra-rows .ac-info { display:block }
.astra-rows .ac-brand { display:block }
.astra-rows .ac-title { font-size:21px; font-weight:730; line-height:1.22; letter-spacing:-.038em; margin:5px 0 7px }
.astra-rows .ac-detail { display:block; font-size:14px }
.astra-rows .ac-note { font-size:13px; margin-top:14px }
.astra-rows .ac-stock::before { width:7px; height:7px }
.astra-rows .ac-favorite {
  position:relative;
  top:0;
  right:0;
  flex:none;
  align-self:flex-start;
  margin:16px clamp(14px,1.6vw,25px) 0 6px;
}
.astra-rows .ac-favorite svg { width:21px; height:21px }
.astra-rows .ac-pay {
  flex-direction:column;
  align-items:stretch;
  gap:15px;
  min-width:250px;
  border-left:1px solid var(--line);
  padding:0 29px;
}
.astra-rows .ac-pay .price { font-size:24px }
.astra-rows .ac-buy { width:auto; height:45px }
.astra-rows .ac-plus { display:none }
@media (hover:hover) {
  .astra-card:hover { border-color:#b5cdef; box-shadow:0 7px 20px #0b38950b }
  .astra-card .ac-buy:hover:enabled { background:#0047c0 }
  .astra-card .ac-favorite:hover { color:#cb2450; background:#f3f7fe }
}
@media (hover:hover) and (prefers-reduced-motion:no-preference) {
  .astra-card .ac-content:hover .ac-photo { transform:scale(1.04) }
}
@media (max-width:1250px) {
  .astra-grid { grid-template-columns:repeat(3,minmax(0,1fr)) }
  .astra-rows .ac-pay { min-width:224px; padding:0 21px }
  .astra-rows .ac-pay .price { font-size:22px }
  .astra-rows .ac-content { padding-left:16px }
}
@media (max-width:1140px) {
  .astra-featured { grid-template-columns:repeat(4,minmax(0,1fr)) }
}
@media (max-width:1050px) {
  .astra-grid { grid-template-columns:repeat(2,minmax(0,1fr)) }
  .astra-rows .ac-title { font-size:17px }
  .astra-rows .ac-content { gap:15px }
  .astra-rows .ac-pay { min-width:185px; padding:0 15px }
  .astra-rows .ac-buy { font-size:13px; gap:7px }
  .astra-rows .ac-pay .price { font-size:18px }
  .astra-rows :is(.ac-detail,.ac-note) { font-size:12px }
  .astra-rows .ac-favorite { margin:12px 5px 0 0 }
}
@media (max-width:975px) {
  .astra-featured { gap:11px }
  .astra-featured .ac-content { padding-inline:12px }
  .astra-featured .ac-pay { padding:12px }
}
@media (max-width:910px) {
  .astra-grid { grid-template-columns:repeat(3,minmax(0,1fr)) }
}
@media (max-width:860px) {
  .astra-featured { grid-template-columns:repeat(3,minmax(0,1fr)) }
}
@media (max-width:740px) {
  .astra-cards { grid-template-columns:repeat(2,minmax(0,1fr)); gap:11px }
  .astra-card { border-radius:13px }
  .astra-card .ac-photo { height:clamp(123px,33vw,165px); padding:15px 0; margin:0 1px }
  .astra-card .ac-content { padding:0 11px }
  .astra-card .ac-info { gap:4px }
  .astra-card .ac-brand { font-size:11.6px }
  .astra-card .ac-title { font-size:clamp(13.5px,3.72vw,16px) }
  .astra-card .ac-detail { font-size:12px }
  .astra-card .ac-pay { padding:10px 11px 12px }
  .astra-card .ac-pay .price { font-size:clamp(11.5px,8.3cqi,18px) }
  .astra-card .ac-buy { width:32px; height:32px; border-radius:9px }
  .astra-card .ac-favorite { top:0; right:0; background:transparent }
  .astra-card .ac-favorite svg { background:#ffffffea; box-shadow:0 0 0 4px #ffffffea; border-radius:50% }
  .astra-card .ac-favorite svg { width:17px; height:17px }
  .astra-rows { grid-template-columns:minmax(0,1fr); gap:10px }
  .astra-rows .astra-card {
    display:block;
    min-height:126px;
    padding:13px 13px 11px min(calc(31% + 18px),175px);
  }
  .astra-rows .ac-content { display:block; padding:0 }
  .astra-rows .ac-photo {
    position:absolute;
    left:10px;
    top:11px;
    width:31%;
    height:calc(100% - 22px);
    max-width:145px;
    padding:4px;
  }
  .astra-rows .ac-info { display:flex }
  .astra-rows .ac-title { margin:0; padding-right:6px; font-size:clamp(14.3px,3.95vw,18px) }
  .astra-rows .ac-detail { line-height:1.23 }
  .astra-rows .ac-note { order:-1; margin:0; font-size:11px }
  .astra-rows .ac-brand { order:-2 }
  .astra-rows .ac-stock::before { width:6px; height:6px }
  .astra-rows :is(.ac-warranty,.ac-buy span) { display:none }
  .astra-rows .ac-favorite { position:absolute; top:0; left:0; margin:0 }
  .astra-rows .ac-pay {
    flex-direction:row;
    align-items:center;
    min-width:0;
    padding:0;
    border:none;
    margin-top:6px;
    gap:4px;
  }
  .astra-rows .ac-pay .price { font-size:clamp(15px,4.23vw,20px) }
  .astra-rows .ac-buy { width:42px; height:35px }
}
@media (max-width:374px) {
  .astra-cards:not(.astra-rows) :is(.ac-content,.ac-pay) { padding-inline:8px }
  .astra-cards:not(.astra-rows) .ac-photo { height:115px }
  .astra-cards:not(.astra-rows) .ac-buy { width:30px; height:30px }
  .astra-cards:not(.astra-rows) .ac-pay .price { font-size:clamp(11.6px,8cqi,13px); letter-spacing:-.055em }
  .astra-card .ac-note { font-size:10px }
  .astra-rows .astra-card { padding-left:calc(30% + 13px); padding-right:11px }
  .astra-rows .ac-photo { left:6px; width:30% }
  .astra-rows .ac-title { font-size:14px }
}
`;
