export const listingStyles = `
.listing-top,
.list-tools,
.sort-label,
.view-switch,
.view-switch button,
.filter-launch,
.filters-header,
.filters-cats button,
.prices,
.checks label,
.filters summary,
.chips,
.chips button,
.filter-actions {
  display: flex;
  align-items: center;
}
.listing-top .skip-products {
  position: absolute;
  z-index: 5;
  padding: 12px 16px;
  min-height: 44px;
  color: white;
  background: #034fc4;
  border-radius: 8px;
}
.skip-products:not(:focus) {
  clip-path: inset(50%);
  pointer-events: none;
}
.listing-top {
  justify-content: space-between;
  min-height: 90px;
  gap: 14px;
}
.list-tools {
  gap: 23px;
}
.sort-label,
.filter-launch {
  font-size: 14px;
  color: var(--mut);
  gap: 10px;
}
.select-order {
  position: relative;
}
.select-order svg {
  position: absolute;
  top: calc(50% - 8px);
  right: 12px;
  pointer-events: none;
  color: var(--ink);
}
.select-order select,
.view-switch,
.filter-launch {
  border-radius: 10px;
  padding: 0 14px;
  height: 41px;
  border: 1px solid var(--line);
  background: white;
  gap: 10px;
  font-weight: 570;
  color: var(--ink);
}
.select-order select {
  appearance: none;
  padding: 0 38px 0 14px;
  cursor: pointer;
}
.view-switch {
  gap: 0;
  padding: 4px;
  color: var(--mut);
}
.view-switch button {
  height: 100%;
  width: 37px;
  justify-content: center;
  border-radius: 7px;
}
.view-switch button[aria-pressed='true'] {
  background: #e2eeff;
  color: var(--blue);
}
.filter-launch {
  display: none;
}
.results-layout {
  display: grid;
  grid-template-columns: clamp(218px, 18vw, 259px) minmax(0, 1fr);
  gap: 23px;
  align-items: start;
}
.saved-view .results-layout {
  grid-template-columns: 100%;
}
.filter-rail,
.no-items {
  border: 1px solid var(--line);
  background: white;
  border-radius: 16px;
}
.filter-rail {
  padding: 0 clamp(12px, 1.26vw, 18px) 4px;
}
.filters-header {
  gap: 11px;
  border-bottom: 1px solid var(--line);
  height: 61px;
}
.filters h2 {
  font-size: 18px;
  font-weight: 750;
}
.filters-cats {
  padding: 11px 0;
}
.filters-cats button {
  width: 100%;
  height: 44px;
  gap: 11px;
  padding: 0 10px;
  font-size: 14px;
  font-weight: 540;
  border-radius: 9px;
}
.filters-cats small {
  margin-left: auto;
  color: var(--mut);
  font-weight: 480;
  font-size: 13px;
}
.filters-cats svg {
  color: var(--mut);
}
.filters-cats button[aria-pressed='true'],
.filters-cats button[aria-pressed='true'] :is(svg, small) {
  color: var(--blue);
  font-weight: 690;
}
.filters-cats button[aria-pressed='true'] {
  background: var(--pale);
}
.filters details {
  border-top: 1px solid var(--line);
}
.filters summary {
  justify-content: space-between;
  min-height: 55px;
  list-style: none;
  font-weight: 630;
  cursor: pointer;
}
.filters summary::-webkit-details-marker {
  display: none;
}
.filters details[open] summary svg {
  transform: rotate(180deg);
}
.checks {
  padding-bottom: 11px;
}
.checks label {
  gap: 11px;
  cursor: pointer;
  height: 38px;
  font-size: 14px;
}
.checks input {
  margin: 0;
  width: 17px;
  height: 17px;
  accent-color: var(--blue);
}
.prices {
  gap: 8px;
  padding: 1px 0 13px;
}
.prices label {
  font-size: 12px;
  color: var(--mut);
  font-weight: 550;
  flex: 1;
  min-width: 0;
}
.prices input {
  width: 100%;
  margin-top: 5px;
  border: 1px solid #adbeda;
  border-radius: 7px;
  height: 38px;
  padding: 0 6px;
  font-size: 14px;
  color: var(--ink);
  appearance: textfield;
}
.prices input::-webkit-inner-spin-button {
  appearance: none;
}
.filters .ghost-btn {
  margin-bottom: 16px;
  height: 39px;
  width: 100%;
  font-size: 14px;
}
.bad-price {
  font-size: 13px;
  color: #b23d2a;
  margin-bottom: 10px;
}
.chips {
  gap: 9px;
  flex-wrap: wrap;
  margin: 0 0 17px;
}
.chips button {
  gap: 7px;
  border-radius: 24px;
  border: 1px solid #c4d9f9;
  background: #e7f1ff;
  color: #064bb2;
  font-size: 13px;
  font-weight: 540;
  min-height: 35px;
  padding: 6px 14px;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.chips .clear-all {
  background: none;
  border: none;
  font-weight: 600;
}
.no-items {
  text-align: center;
  padding: 75px 22px;
  display: grid;
  justify-items: center;
  gap: 14px;
}
.no-items > svg {
  color: var(--blue);
  margin-bottom: 7px;
}
.no-items p {
  color: var(--mut);
}
.no-items button {
  margin-top: 12px;
}
.filter-actions {
  background: white;
  position: sticky;
  bottom: 0;
  justify-content: space-between;
  padding: 15px 0 calc(14px + var(--safe));
  border-top: 1px solid var(--line);
}
@media (max-width: 830px) {
  .results-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .filter-launch {
    display: flex;
  }
  .filter-rail {
    display: none;
  }
  .listing-top {
    display: block;
    padding: 17px 0 15px;
  }
  .list-tools {
    justify-content: space-between;
    margin-top: 14px;
    gap: 6px;
  }
  .filter-launch,
  .select-order select,
  .view-switch {
    font-size: 13px;
    height: 40px;
    gap: 8px;
  }
  .filter-launch {
    padding: 0 12px;
  }
  .select-order select {
    padding: 0 31px 0 10px;
  }
  .view-switch {
    gap: 0;
  }
  .view-switch button {
    width: 32px;
  }
}
.catalog-listing{padding-bottom:calc(44px + var(--dock-reserve))}
.listing-top h1{display:flex;gap:14px;align-items:baseline;flex-wrap:wrap;overflow-wrap:anywhere}
.listing-top h1 span{font:500 15px/1.3 Inter,sans-serif;color:var(--mut);letter-spacing:-.02em}
.results-layout>div{min-width:0}
.filters .ghost-btn{border:1px solid #bcd3fb;color:var(--blue);border-radius:9px;text-align:center;font-weight:650}
.filters .ghost-btn:hover,.filters-cats button:hover,.view-switch button:hover,.listing-cats button:hover{background:var(--pale);color:var(--blue)}
.filters button:disabled{opacity:.6}
.filters .sml-facets{margin:5px 0 18px}
.filters .sml-facet-group{gap:9px}
.filters .sml-facet-title{font-size:14px;color:var(--ink)}
.filters .sml-facet-values button[aria-pressed=true]{background:var(--blue);border-color:var(--blue)}
.filter-actions{z-index:3;gap:10px;color:var(--blue);font-size:14px;font-weight:600}
.filter-actions button{min-height:44px}
.filters-cats button{height:auto;min-height:44px;overflow-wrap:anywhere}
#mobileFilterSheet .filters{padding-inline:18px}
#mobileFilterSheet .sml-facets{margin:6px 0 20px}
#mobileFilterSheet .checks label{height:44px}
#mobileFilterSheet .prices input{font-size:16px;height:44px}
#mobileFilterSheet{scroll-padding-block:70px 86px;padding-bottom:0}
.listing-primary{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;font-size:14px;padding:0 16px;font-weight:650;background:var(--blue);color:white;border-radius:12px}
.listing-primary:hover{background:#003ba5}
#conceptDialogContents{padding:0 20px 18px}
.saved-empty{padding:25px 0;display:grid;justify-items:center;gap:18px}
.saved-empty>svg,.saved-item b{color:var(--blue)}
.saved-item{display:flex;align-items:center;gap:4px;border-bottom:1px solid var(--line)}
.saved-item button:first-child{flex:1;font-weight:650;display:flex;align-items:center;gap:12px;min-width:0;font-size:14px;padding:15px 0;overflow-wrap:anywhere}
.saved-item button:first-child:hover{color:var(--blue)}
.saved-item button:last-child{width:44px;height:44px;display:grid;place-items:center;color:var(--blue);border-radius:50%}
.saved-item img{width:60px;height:72px;object-fit:contain}
.saved-item small,.saved-item b{display:block;margin-top:4px}
.saved-item small{color:var(--mut);font-weight:450}
#conceptToast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);max-width:calc(100vw - 32px);width:max-content;pointer-events:none;text-align:center;padding:13px 20px;font-size:14px;font-weight:600;background:var(--deep);color:white;border-radius:14px;box-shadow:0 10px 35px #001e4a33;opacity:0;z-index:50;transition:opacity .2s}
#conceptToast.visible{opacity:1}
@media(max-width:1000px){.sort-label>span{display:none}.results-layout{gap:14px}}
@media(max-width:830px){
  #conceptToast{bottom:calc(100px + var(--safe))}
  .listing-top h1{font-size:25px;gap:10px}
  .listing-top h1 span{font-size:13px}
  .listing-top .sort-label{min-width:0}
  .list-tools .select-order{min-width:0}
  .list-tools .select-order select{max-width:100%}
  .listing-cats{display:flex;gap:8px;overflow:auto;scrollbar-width:none;margin:0 -4px 10px;padding:4px 4px 6px}
  .listing-cats button{flex:none;min-height:38px;border:1px solid var(--line);background:white;border-radius:20px;padding:0 14px;font-size:13px;font-weight:550}
  .listing-cats button[aria-pressed=true]{background:var(--deep);border-color:var(--deep);color:white}
  .no-items h2{font-size:21px}
  .chips{gap:6px}
  .chips button{min-height:38px}
}
@media(max-width:374px){
  .list-tools .filter-launch{padding:0 8px;gap:5px}
  .list-tools .view-switch{padding:3px}
  .list-tools .view-switch button{width:29px}
  .list-tools .select-order select{font-size:12px;padding:0 19px 0 6px}
  .list-tools .select-order svg{right:4px}
}
`;
