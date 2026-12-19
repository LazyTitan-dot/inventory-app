export const galleryStyles = `
#imageViewer{position:fixed;inset:0;margin:0;border:0;padding:0;width:100%;height:100%;height:100dvh;max-width:none;max-height:none;background:#fff;color:#252525;overflow:hidden;overscroll-behavior:contain}
#imageViewer:not([open]){display:none}#imageViewer::backdrop{background:transparent}.shop-body.viewer-open{overflow:hidden}
.viewer-layout{height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)}
.viewer-toolbar{display:flex;justify-content:flex-end;align-items:center;gap:12px;padding:12px 22px 0;z-index:2}
.viewer-btn{background:#fff;border:0;color:#616161;border-radius:50%;width:48px;height:48px;display:grid;place-items:center;flex:none;padding:0;cursor:pointer}
.viewer-btn .icon{width:25px;height:25px;stroke-width:1.8}.viewer-btn:hover{background:#f4f6f8}.viewer-btn[aria-pressed=true]{background:#eef6fc;color:#086cae}
.viewer-main{display:grid;grid-template-columns:64px minmax(0,1fr) 64px;gap:12px;align-items:center;min-height:0;padding:0 24px;position:relative}
.viewer-arrow{color:#252525;justify-self:center}.viewer-arrow .icon{stroke-width:2.8}.viewer-arrow.prev .icon{transform:rotate(180deg)}.viewer-arrow:disabled{opacity:.23;cursor:default;background:transparent}
.viewer-canvas{height:100%;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;overflow:hidden;touch-action:pan-y;position:relative;padding:20px 0}
.viewer-photo{position:relative;display:grid;place-items:center;width:100%;height:100%;max-width:1100px;text-align:center;pointer-events:none;transition-property:none}
.viewer-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#fff;user-select:none;-webkit-user-drag:none}
.viewer-pending{opacity:0}
/* The global reduced-motion rule sets a tiny duration on every property. Zoom needs final bounds immediately. */
@media(prefers-reduced-motion:reduce){#imageViewer,#imageViewer *{transition-property:none}}
@media(prefers-reduced-motion:no-preference){
  #imageViewer[open]{animation:viewer-open .2s ease-out}
  .viewer-current{animation:viewer-reveal .3s cubic-bezier(.22,.7,.25,1)}
  .touch-zoom-canvas:not([data-gesturing]) .viewer-photo{transition:transform .26s cubic-bezier(.22,.7,.25,1)}
}
@keyframes viewer-open{from{opacity:0}}
@keyframes viewer-reveal{from{opacity:0;transform:translateX(var(--slide)) scale(1.035)}}
.viewer-canvas.zoomed{overflow:auto;touch-action:auto;display:block;padding:0;overscroll-behavior:contain;cursor:grab}
.viewer-canvas.zoomed.is-mouse-dragging{cursor:grabbing;scroll-behavior:auto}
.viewer-canvas.zoomed .viewer-photo{width:175%;height:175%;max-width:none}
@media(hover:none) and (pointer:coarse){.viewer-canvas.zoomed{cursor:auto}}
.viewer-footer{text-align:center;color:#737373;font-size:12px;min-height:38px;padding:8px 16px 16px;line-height:1.4}
@media(max-width:600px){.viewer-toolbar{padding:8px 10px 0;gap:6px}.viewer-main{grid-template-columns:44px minmax(0,1fr) 44px;gap:0;padding:0 4px}.viewer-btn{width:44px;height:44px}.viewer-btn .icon{width:23px;height:23px}.viewer-canvas{padding:12px 0}.viewer-footer{font-size:11px}}
@media(max-width:830px){
#imageViewer .viewer-canvas.touch-zoom-canvas {
    touch-action:none;overflow:hidden;overscroll-behavior:contain;display:flex;padding:0;
  }
  #imageViewer .viewer-canvas.touch-zoom-canvas .viewer-photo {
    max-width:none;transform:translate3d(var(--touch-x,0px),var(--touch-y,0px),0) scale(var(--touch-zoom,1));
  }
  #imageViewer .viewer-main:has(.touch-zoom-canvas) {grid-template-columns:minmax(0,1fr);padding:0;gap:0;}
  #imageViewer .viewer-main:has(.touch-zoom-canvas) .viewer-arrow {position:absolute;z-index:2;right:4px;background:#ffffffcc;}
  #imageViewer .viewer-main:has(.touch-zoom-canvas) .viewer-arrow.prev {left:4px;right:auto;}
}
.viewer-btn:disabled{opacity:.3}
`;
