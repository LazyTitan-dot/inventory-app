import { samsungProductStyles } from './samsungProductStyles';
import { iphoneUltraStyles } from './iphoneUltraStyles';
import { hisenseUltraStyles } from './hisenseUltraStyles';

export const productDetailStyles = samsungProductStyles + iphoneUltraStyles + hisenseUltraStyles + `
.pdp {background: #fff}
.pd {
  color: var(--ink);
  font-size: 14px;
  letter-spacing: -0.018em;
  line-height: 1.35;
}
.pd button,
.pd summary {
  cursor: pointer;
}
.pd :disabled {
  cursor: default;
}
.pd svg {
  display: block;
  flex-shrink: 0;
  stroke-width: 1.85;
}
.pd button:focus-visible,
.pd summary:focus-visible,
.pd input:focus-visible {
  outline: 3px solid #1691f4;
  outline-offset: 2px;
}
.pd-crumbs,
.pd-brand,
.pd-status,
.pd-warranty,
.pd-link,
.pd-split,
.pd-fit,
.pd-highlights > div,
.pd-measure-link,
.pd-buy,
.pd-fulfill summary,
.pd-incart,
.pd-qty,
.pd-qty > div,
.pd-tabs,
.pd-banner {
  display: flex;
  align-items: center;
}
.pd-crumbs {
  gap: 10px;
  color: var(--mut);
  min-height: 72px;
  font-size: 13px;
  font-weight: 500;
  flex-wrap: wrap;
  padding: 9px 0;
}
.pd-crumbs :is(button, a, span) {
  display: grid;
  place-items: center;
  min-height: 36px;
}
.pd-crumbs button:first-child {
  width: 30px;
  margin-left: -7px;
}
.pd-crumbs > svg {
  color: #8aa1b9;
}
.pd-crumbs span {
  color: var(--ink);
}
.pd-crumbs button:hover,
.pd-tabs button:hover,
.pd-fulfill summary:hover b {
  color: var(--blue);
}
.pd :is(h1, h3), .pd-price b, .pd-sizes b, .pd-banner strong {
  font-family: Jakarta, Inter, sans-serif;
  font-weight: 800;
  letter-spacing: -0.042em;
}
.pd-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.23fr) minmax(0, 1fr) clamp(295px, 25.7%, 335px);
  gap: clamp(20px, 2.65vw, 38px);
  align-items: start;
}
.pd-gallery {
  display: flex;
  gap: 14px;
  min-width: 0;
}
.pd-thumbs {
  display: flex;
  gap: 12px;
  flex-direction: column;
}
.pd-thumbs button {
  width: clamp(55px, 5.2vw, 74px);
  aspect-ratio: 74/68;
  padding: 5px;
  border: 1px solid var(--line);
  border-radius: 10px;
  overflow: hidden;
}
.pd-thumbs button:hover {
  border-color: #699fec;
}
.pd-thumbs [aria-pressed='true'] {
  background: #f2f8ff;
  border: 2px solid var(--blue);
}
.pd-frame {
  position: relative;
  flex: 1;
  min-width: 0;
  height: clamp(347px, 28vw, 402px);
  background: linear-gradient(157deg, #f3f8fe, #edf4fa 80%);
  border-radius: 16px;
  overflow: hidden;
}
.pd-open {
  display: grid;
  place-items: center;
  touch-action: pan-y pinch-zoom;
  width: 100%;
  height: 100%;
}
.pd-art {
  position: absolute;
  width: 80%;
  height: 73%;
  top: 13.5%;
  left: 10%;
  display: block;
  pointer-events: none;
}
.pd-art[data-front=true] {
  left: 5.5%;
  width: 89%;
  filter: drop-shadow(0 11px 7px #17305833);
}
.pd-dots {
  display: none;
}
.pd-icon {
  display: grid;
  place-items: center;
  height: 42px;
  width: 42px;
  flex: none;
  color: var(--ink);
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 50%;
}
.pd-heart,
.pd-expand {
  position: absolute;
  top: 12px;
}
.pd-expand {
  right: 12px;
}
.pd-heart {
  left: 12px;
}
.pd-heart[aria-pressed='true'] {
  color: var(--blue);
}
.pd-icon:hover,
.pd-open:hover .pd-expand {
  color: var(--blue);
  border-color: #bdd4f9;
}
.pd-synopsis {
  padding-top: 6px;
}
.pd-brand {
  gap: 12px;
  align-items: baseline;
  color: var(--mut);
  font-size: 14px;
  font-weight: 540;
  letter-spacing: 0;
}
.pd-brand b {
  color: var(--blue);
  text-transform: uppercase;
  letter-spacing: 0.07em;
  font-weight: 760;
}
.pd-status {
  margin-left: auto;
  gap: 7px;
  font-weight: 610;
  font-size: 13px;
  color: #08725b;
  letter-spacing: -0.018em;
}
.pd-status:before {
  display: block;
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}
.pd-status[data-stock='false'] {
  color: #8c3841;
}
.pd .pd-title h1 {
  font-size: clamp(26px, 2.32vw, 34px);
  line-height: 1.13;
  margin: 14px 0;
  letter-spacing: -0.05em;
  text-wrap: balance;
}
.pd-title p {
  font-size: 16px;
  font-weight: 540;
  margin-bottom: 13px;
  overflow-wrap: anywhere;
}
.pd-warranty {
  gap: 8px;
  font-size: 14px;
  font-weight: 520;
  color: var(--mut);
}
.pd-warranty svg,
.pd-link,
.pd-measure-link svg,
.pd-fulfill summary svg:first-child,
.pd-highlights svg,
.pd-banner > svg,
.pd-notes svg {
  color: var(--blue);
}
.pd-options,
.pd-highlights,
.pd-summary {
  border-top: 1px solid var(--line);
  padding-top: 22px;
  margin-top: 25px;
}
.pd-split {
  justify-content: space-between;
  font-size: 16px;
}
.pd-split b {
  font-weight: 680;
}
.pd-link {
  gap: 7px;
  font-weight: 630;
  font-size: 14px;
  min-height: 40px;
  margin: -9px 0;
}
.pd-link:hover,
.pd-incart:hover {
  text-decoration: underline;
}
.pd-sizes {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin: 15px 0;
}
.pd-sizes button {
  position: relative;
  display: grid;
  gap: 4px;
  border-radius: 11px;
  border: 1px solid #cddae9;
  padding: 13px 0;
}
.pd-sizes [aria-pressed='true'] {
  color: #064dc6;
  background: var(--pale);
  box-shadow: inset 0 0 0 1px var(--blue);
  border-color: var(--blue);
}
.pd-sizes button:hover {
  border-color: var(--blue);
}
.pd-sizes b {
  font-size: 21px;
}
.pd-sizes span {
  font-size: clamp(11px, 0.88vw, 12.5px);
  font-weight: 580;
}
.pd-sizes svg {
  position: absolute;
  top: 9px;
  right: 8px;
}
.pd-fit {
  gap: 7px;
  font-size: 13px;
  color: var(--mut);
}
.pd-highlights {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px 13px;
}
.pd-highlights > div,
.pd-measure-link,
.pd-fulfill summary {
  gap: 12px;
  font-size: 13px;
  color: var(--mut);
  text-align: left;
}
.pd-highlights b,
.pd-measure-link b,
.pd-fulfill b {
  display: block;
  color: var(--ink);
  font-size: 14px;
  font-weight: 620;
  line-height: 1.35;
  margin-bottom: 3px;
}
.pd-measure-link {
  width: 100%;
  padding: 16px;
  background: var(--pale);
  border-radius: 12px;
  margin-top: 22px;
}
.pd-measure-link svg:last-child {
  margin-left: auto;
}
.pd-summary p {
  line-height: 1.6;
  color: var(--mut);
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.pd-summary .pd-link {
  margin-top: 6px;
}
.pd-actions {
  border-radius: 16px;
  border: 1px solid var(--line);
  background: white;
  padding: clamp(17px, 1.7vw, 24px);
  box-shadow: 0 5px 20px #052d730a;
}
.pd-price b {
  display: block;
  font-size: clamp(25px, 2.02vw, 29px);
  line-height: 1.28;
  letter-spacing: -0.048em;
}
.pd-price span {
  display: block;
  font-size: 13px;
  color: var(--mut);
  margin-top: 4px;
}
.pd-qty {
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  font-weight: 600;
  margin-top: 22px;
}
.pd-qty > div {
  border: 1px solid var(--line);
  border-radius: 9px;
  font-size: 15px;
  justify-content: space-between;
  color: var(--blue);
}
.pd-qty button {
  display: grid;
  place-items: center;
  width: 40px;
  height: 38px;
}
.pd-qty button:disabled {
  color: #99b1cf;
}
.pd-qty output {
  min-width: 23px;
  text-align: center;
}
.pd-qty small {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  width: 100%;
  color: var(--mut);
}
.pd-qty small b {
  color: var(--ink);
}
.pd-purchase {
  margin-top: 16px;
}
.pd-buy {
  width: 100%;
  height: 51px;
  border-radius: 10px;
  gap: 10px;
  justify-content: center;
  color: white;
  background: var(--blue);
  font-weight: 650;
  font-size: 16px;
}
.pd-buy:disabled {
  background: #647996;
}
.pd-buy:enabled:hover {
  background: #0546b9;
}
.pd-incart {
  color: var(--blue);
  font-size: 13px;
  gap: 7px;
  margin: 6px auto -10px;
  min-height: 38px;
  font-weight: 620;
}
.pd-fulfill {
  margin-top: 22px;
}
.pd-fulfill details {
  border-top: 1px solid var(--line);
}
.pd-fulfill summary {
  list-style: none;
  padding: 10px 0;
  min-height: 55px;
}
.pd-fulfill summary::-webkit-details-marker {
  display: none;
}
.pd-fulfill summary svg:last-child {
  margin-left: auto;
}
.pd-fulfill details:not(:first-child) b {
  margin-bottom: 0;
}
.pd-fulfill details[open] summary svg:last-child {
  transform: rotate(90deg);
}
.pd-fulfill details:first-child summary {
  min-height: 82px;
}
.pd-fulfill p {
  font-size: 13px;
  color: var(--mut);
  padding: 0 0 18px 34px;
  line-height: 1.5;
}
.pd-tabs {
  height: 70px;
  gap: clamp(20px, 3vw, 48px);
  border-bottom: 1px solid var(--line);
  margin-top: 20px;
  scroll-margin-top: 100px;
}
.pd-tabs button {
  font-size: 16px;
  font-weight: 580;
  color: var(--mut);
  border-bottom: 3px solid transparent;
  height: 100%;
}
.pd-tabs [aria-selected='true'] {
  color: var(--blue);
  border-color: var(--blue);
  font-weight: 660;
}
.pd-content {
  margin-top: 26px;
}
.pd-banner {
  width: 100%;
  background: linear-gradient(100deg, #d8e8ff, #eaf4ff);
  height: 139px;
  gap: 40px;
  border-radius: 17px;
  overflow: hidden;
  text-align: left;
}
.pd-banner img {
  width: 34%;
  height: 100%;
  object-fit: cover;
  mask-image: linear-gradient(to left, transparent, #000 25%);
}
.pd-banner strong {
  display: block;
  font-size: 26px;
  margin-bottom: 7px;
  line-height: 1.2;
}
.pd-banner span span {
  color: var(--mut);
  font-size: 16px;
}
.pd-banner > svg {
  margin-left: auto;
  margin-right: 37px;
}
.pd-banner.pd-wine {
  background: #351025;
  color: white;
}
.pd-wine span span,
.pd-wine > svg {
  color: #f4d9df;
}
.pd-wine img {
  object-position: center 14%;
}
.pd-banner.pd-room {
  background: #f3ebe2;
}
.pd-room img {
  object-position: center 32%;
}
.pd h3 {
  font-size: 21px;
  line-height: 1.25;
}
.pd-notes p,
.pd-notes small {
  display: block;
  color: var(--mut);
  font-size: 15px;
  line-height: 1.6;
  margin-top: 10px;
}
.pd-notes small {
  font-size: 13px;
}
.pd-notes {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}
.pd-two {
  grid-template-columns: 1fr 1fr;
}
.pd-notes article {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 25px;
  border: 1px solid var(--line);
  border-radius: 15px;
}
.pd-notes article {
  justify-content: flex-start;
}
.pd-notes svg {
  margin-bottom: 15px;
}
.pd-table {
  margin: 0;
}
.pd-table div {
  display: grid;
  grid-template-columns: 1fr 2fr;
  padding: 15px 20px;
  gap: 20px;
}
.pd-table div:nth-child(odd) {
  background: #f2f6fc;
  border-radius: 7px;
}
.pd-table dt {
  font-weight: 620;
}
.pd-table dd {
  margin: 0;
  color: var(--mut);
  overflow-wrap: anywhere;
}
.pd-sizes button {
  text-align: center;
}
@media (max-width: 1190px) {
  .pd-layout {
    grid-template-columns: minmax(0, 1.06fr) minmax(0, 1fr) 269px;
    gap: 20px;
  }
  .pd-gallery {
    flex-direction: column-reverse;
  }
  .pd-thumbs {
    flex-direction: row;
  }
  .pd-thumbs button {
    width: 19%;
    max-width: 74px;
  }
  .pd-frame {
    flex: none;
    height: 305px;
  }
  .pd-highlights > div {
    gap: 8px;
  }
  .pd-highlights b {
    font-size: 13px;
  }
  .pd-highlights span,
  .pd-fit {
    font-size: 12px;
  }
  .pd-sizes {
    gap: 6px;
  }
  .pd-sizes svg {
    top: 5px;
    right: 4px;
    width: 13px;
  }
  .pd-brand {
    font-size: 13px;
  }
  .pd-fulfill summary {
    gap: 9px;
  }
  .pd-fulfill summary b {
    font-size: 13px;
  }
  .pd-tabs {
    scroll-margin-top: 32px;
  }
  .pd-notes {
    grid-template-columns: 1fr 1fr;
  }
}
@media (min-width: 831px) and (max-width: 1060px) {
  .pd-layout {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 25px;
  }
  .pd-actions {
    grid-column: 1/-1;
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 42px;
    align-items: center;
    padding: 18px 26px;
  }
  .pd-fulfill {
    grid-column: 2;
    grid-row: 1/5;
    margin: 0;
  }
  .pd-fulfill details:first-child {
    border: none;
  }
  .pd-fulfill details:first-child summary {
    min-height: 64px;
  }
  .pd-qty {
    margin-top: 9px;
  }
  .pd-content .pd-banner {
    gap: 24px;
  }
  .pd .pd-title h1 {
    font-size: clamp(26px, 3.1vw, 33px);
  }
  .pd .pd-sizes span {
    font-size: 12px;
  }
}
@media (max-width: 830px) {
  .pd {
    padding-top: 19px;
  }
  .pd-crumbs {
    display: none;
  }
  .pd-layout {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 0;
  }
  .pd-synopsis,
  .pd-actions {
    display: contents;
  }
  .pd-title {
    order: -1;
  }
  .pd-brand,
  .pd-status {
    font-size: 12px;
    gap: 9px;
  }
  .pd-status {
    gap: 5px;
  }
  .pd-status:before {
    width: 6px;
    height: 6px;
  }
  .pd .pd-title h1 {
    font-size: clamp(23px, 6.46vw, 30px);
    margin: 9px 0 17px;
    line-height: 1.14;
  }
  .pd .pd-title p {
    font-size: 14px;
    line-height: 1.4;
    margin: -8px 0 14px;
  }
  .pd-thumbs {
    display: none;
  }
  .pd-frame {
    height: clamp(216px, 61.54vw, 345px);
    border-radius: 14px;
  }
  .pd-art {
    height: 73%;
    top: 12%;
  }
  .pd-art[data-front=true] {
    width: 73%;
    left: 13.5%;
    top: 12%;
  }
  .pd-heart,
  .pd-expand {
    width: 36px;
    height: 36px;
    top: 9px;
  }
  .pd-heart {
    left: 9px;
  }
  .pd-expand {
    right: 9px;
  }
  .pd-heart:before, .pd .pdp-share:before {
    content: '';
    position: absolute;
    inset: -5px;
  }
  .pd-heart svg,
  .pd-expand svg {
    width: 17px;
  }
  .pd-dots {
    position: absolute;
    display: flex;
    justify-content: center;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);
  }
  .pd-dots button {
    height: 34px;
    width: 30px;
    display: grid;
    place-items: center;
  }
  .pd-dots i {
    width: 7px;
    height: 7px;
    background: #a3c1ee;
    border-radius: 10px;
  }
  .pd-dots [aria-pressed='true'] i {
    width: 22px;
    background: var(--blue);
  }
  .pd-options,
  .pd-measure-link {
    order: 1;
  }
  .pd-options {
    padding: 0;
    border: none;
    margin-top: 21px;
  }
  .pd-split {
    font-size: 15px;
  }
  .pd-link {
    font-size: 13px;
    gap: 6px;
  }
  .pd-sizes {
    gap: 8px;
    margin: 12px 0;
  }
  .pd-sizes b {
    font-size: 19px;
  }
  .pd-sizes span {
    font-size: clamp(11px, 3vw, 13px);
  }
  .pd-sizes svg {
    width: 14px;
    right: 6px;
    top: 6px;
  }
  .pd-fit {
    font-size: 12.5px;
  }
  .pd-warranty {
    order: 2;
    margin-top: 18px;
    padding: 11px 12px;
    border-radius: 8px;
    background: var(--pale);
    font-size: 13px;
    color: #12437c;
  }
  .pd-fulfill {
    order: 3;
    margin-top: 11px;
  }
  .pd-fulfill summary {
    gap: 12px;
    font-size: 12px;
    min-height: 52px;
  }
  .pd-fulfill summary b {
    font-size: 13.5px;
  }
  .pd-fulfill details:first-child {
    border-top: 0;
  }
  .pd-fulfill details:first-child summary {
    min-height: 65px;
  }
  .pd-qty,
  .pd-incart {
    order: 4;
  }
  .pd-qty {
    margin: 0;
    padding: 12px 0;
    border-top: 1px solid var(--line);
  }
  .pd-incart {
    margin: 0;
  }
  .pd-actions > .pd-price,
  .pd-qty small {
    display: none;
  }
  .pd-highlights {
    order: 5;
    margin-top: 10px;
    gap: 19px 12px;
  }
  .pd-summary {
    display: none;
  }
  .pd-tabs {
    margin-top: 22px;
    gap: 4px 10px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    height: auto;
    scroll-margin-top: 15px;
    border-bottom: none;
  }
  .pd-tabs button {
    font-size: 13px;
    min-height: 41px;
    text-align: center;
    border-width: 2px;
    border-color: var(--line);
  }
  .pd-tabs button:only-child,
  .pd-tabs button:last-child:nth-child(odd) {
    grid-column: 1/-1;
  }
  .pd-tabs [aria-selected='true'] {
    border-color: var(--blue);
  }
  .pd-content {
    margin-top: 19px;
  }
  .pd-banner {
    display: grid;
    grid-template-columns: 1fr auto;
    min-height: 200px;
    height: auto;
    gap: 14px 4px;
    padding-bottom: 18px;
    border-radius: 13px;
  }
  .pd-banner > svg {
    margin: 0 12px 0 0;
    width: 19px;
  }
  .pd-banner > span {
    padding: 0 0 0 16px;
  }
  .pd-banner strong {
    font-size: 19px;
    margin-bottom: 4px;
  }
  .pd-banner span span {
    font-size: 13.5px;
  }
  .pd-banner img {
    width: 100%;
    height: clamp(137px, 37vw, 222px);
    grid-column: 1/-1;
    mask-image: none;
  }
  .pd-banner.pd-room img {
    height: auto;
  }
  .pd h3 {
    font-size: 18px;
  }
  .pd-notes p {
    font-size: 14px;
  }
  .pd-notes {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .pd-notes article {
    padding: 17px;
  }
  .pd-notes article {
    display: block;
  }
  .pd-notes svg {
    float: left;
    margin: 0 11px 0 0;
    width: 21px;
    height: 21px;
  }
  .pd-table div {
    grid-template-columns: 1fr 1.55fr;
    padding: 12px;
    gap: 8px;
    font-size: 13px;
  }
}
@media (max-width: 362px) {
  .pd-fit {
    font-size: 11.5px;
  }
  .pd-sizes {
    gap: 5px;
  }
  .pd-sizes span {
    font-size: 10.5px;
  }
  .pd-sizes svg {
    top: 5px;
    right: 4px;
    width: 12px;
  }
  .pd-brand,
  .pd-status {
    font-size: 11px;
  }
  .pd-brand {
    gap: 6px;
  }
  .pd-highlights {
    gap: 14px 6px;
  }
  .pd-highlights > div {
    gap: 6px;
  }
  .pd-highlights svg {
    width: 19px;
  }
  .pd-highlights b {
    font-size: 12px;
  }
  .pd-tabs button {
    font-size: 12.5px;
  }
}
.pd-open:focus-visible {
  outline-offset: -4px;
}
.pd :is(button, input, summary) {
  scroll-margin-bottom: 110px;
}
@media (max-width: 830px) {
  .pd-dots button {
    width: 37px;
    height: 38px;
  }
}

/* Live catalog controls and delivery notes */
.pd {
  width: min(1304px, 100% - var(--gutter) * 2);
  margin-inline: auto;
  padding-bottom: 40px;
  overflow-wrap: anywhere;
}
.pd-crumbs a {
  text-decoration: none;
  color: inherit;
}
.pd-crumbs a:hover {color: var(--blue)}
.pd .pdp-info {display: contents}
.pd .pd-brand {flex-wrap: wrap}
.pd .pd-status {white-space: nowrap}
.pd .pd-title .iphone-option-grid {display: block}
.pd-variants {grid-template-columns: repeat(auto-fit,minmax(min(144px,100%),1fr))}
.pd-variants b {font-size: 15px; padding: 0 6px}
.pd-fit {padding-block: 10px; margin-block: -10px}
.pd-fit:hover {color: var(--blue)}
.pd .pd-price b {margin: 0; font-variant-numeric: normal}
.pd .pd-fulfill details {
  padding: 0;
  margin: 0;
  border-radius: 0;
  background: none;
}
.pd .pd-fulfill summary {line-height: 1.35; font-weight: 400}
.pd .pd-fulfill p {margin: 0}
.pd .pdp-measurements {margin-top: 0; border: none; order: 1}
.pd .pdp-measurements summary::-webkit-details-marker {display: none}
.pd .pdp-measurements p {margin: 12px 0 0}
.pd .pdp-measurements summary {list-style: none; cursor: pointer}
.pd .pdp-measurements[open] summary svg:last-child {transform: rotate(90deg)}
.pd .pdp-measurements a, .pd-notes a {
  display: inline-flex;
  align-items: center;
  color: var(--blue);
  min-height: 44px;
}
.pd .pdp-installation {margin-top: 16px; color: var(--mut); order: 1}

/* Keep full-size originals available to the storefront's zoom viewer. */
.pd-gallery .pd-open.pdp-photo {
  position: absolute;
  inset: 0;
  height: 100%;
  min-height: 0;
  max-height: none;
  border: 0;
  background: none;
  padding: 0;
  cursor: zoom-in;
}
.pd-art > img, .pd-thumbs button > img {
  width: 100%;
  height: 100%;
  max-height: none;
  object-fit: contain;
  mix-blend-mode: multiply;
}
.pd-gallery .pd-tv {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  container-type: size;
}
.pd .pd-tv .screenTV img {max-height: none; mix-blend-mode: normal}
.pd .pdp-share {position: absolute; right: 12px; bottom: 12px}
.pd .pdp-share svg {width: 18px; height: 18px}
.pd .pdp-share-message {
  position: absolute;
  top: auto;
  right: 12px;
  bottom: 62px;
  padding: 8px 12px;
  border-radius: 10px;
  color: white;
  background: var(--deep);
}
.pd .pd-tabs {scroll-margin-top: 140px}
.pd .pdp-lower {border: 0; padding: 0; margin: 0}
.pd .pd-table {font-size: 15px}
.pd .pd-table dd {text-align: left}
.pd .pd-table > div {border: 0; display: grid}
.pd .pd-related {margin-top: 40px}
.pd .pd-related > h3 {margin-bottom: 20px}
.pd .tv-ultra-specs.tv-ultra-specs-compact,
.pd .iphone-editorial,
.pd .iphone-specs {
  padding: 0;
  margin: 0;
  border: none;
}
.pd .pd-story {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 40px;
  align-items: center;
  margin: 24px 0;
  border-radius: 16px;
  background: #f6f8fc;
  overflow: hidden;
}
.pd .pd-story > div {padding: 32px 0 32px 40px}
.pd .pd-story img {width: 100%; height: 100%; object-fit: cover; max-height: 302px}
.pd .pd-story h3 {font-size: 21px; line-height: 1.25; margin: 0}
.pd .pd-story .pd-link {margin-top: 8px}
.pd .tv-fit h3, .pd .pdp-description h3 {margin-bottom: 12px}
.pd .pdp-description {max-width: 75ch}
.pd .pd-story p, .pd .pdp-description p {
  margin-top: 10px;
  font-size: 15px;
  color: var(--mut);
  line-height: 1.6;
}
@media (max-width: 830px) {
  .pd .pd-story {display: flex; flex-direction: column-reverse; gap: 16px; margin: 17px 0}
  .pd .pd-story > div {width: 100%; padding: 0 16px 20px}
  .pd .pd-story h3 {font-size: 18px}
  .pd .pd-story p {font-size: 14px}
  .pd .pd-story img {max-height: none}
}
.pd-measure, .pd .tv-measurements {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}
.pd .tv-fit, .pd .hisense-guide {
  align-content: center;
  margin-top: 0;
}
.pd .tv-fit {padding: 20px; font-size: 15px}
.pd .tv-blueprint svg {max-height: 250px}
.pd .hisense-blueprint {
  color: #eef8ff;
  border-radius: 16px;
  background: linear-gradient(140deg, #071e48, #0b3973);
}
.pd .hisense-blueprint-content {position: static}
.pd .hisense-guide details[open] summary svg:first-child {transform: none}
@media (max-width: 830px) {
  .pd {padding-bottom: calc(110px + var(--safe))}
  .pd .pdp-share {width: 36px; height: 36px; bottom: 9px; right: 9px}
  .pd .pd-tabs {scroll-margin-top: 75px}
  .pd .pd-dots {max-width: calc(100% - 92px)}
  .pd .pd-dots button {min-width: 0}
  .pd-measure, .pd .tv-measurements {grid-template-columns: 1fr; gap: 14px}
  .pd .tv-fit {font-size: 14px}
  .pd .pd-table {font-size: 13px}
  .pd .pd-incart {justify-content: center}
  #mobileDetailBar:not([hidden]) {
    position: fixed;
    z-index: 21;
    inset: auto 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 15px;
    height: calc(88px + var(--safe));
    padding: 0 var(--gutter) calc(6px + var(--safe));
    margin: 0;
    background: white;
    border-top: 1px solid var(--line);
    box-shadow: 0 -4px 16px #0f42760a;
    font-family: Inter, system-ui, sans-serif;
  }
  #mobileDetailBar > div {display: flex; flex-direction: column}
  #mobileDetailBar #mobileDetailPrice {
    display: block;
    order: -1;
    color: var(--ink);
    font: 800 clamp(17px,4.85vw,23px)/1.28 Jakarta, Inter, sans-serif;
    letter-spacing: -.048em;
    white-space: nowrap;
  }
  #mobileDetailBar small {font-size: 12px; color: var(--mut); margin: 4px 0 0}
  #mobileDetailBar #mobileDetailAdd {
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    color: white;
    background: var(--blue);
    box-shadow: none;
    flex: 1;
    height: 51px;
    min-height: 51px;
    padding: 0 8px;
    max-width: 330px;
    gap: 8px;
    font-size: 14px;
    font-weight: 650;
    white-space: nowrap;
  }
  #mobileDetailBar #mobileDetailAdd:disabled {background: #647996}
  #mobileDetailBar #mobileDetailAdd svg {width: 20px; height: 20px; display: block}
}
@media (max-width: 362px) {
  #mobileDetailBar:not([hidden]) {gap: 8px}
  #mobileDetailBar #mobileDetailPrice {font-size: 16.5px}
  #mobileDetailBar small {font-size: 11px}
  #mobileDetailBar #mobileDetailAdd {font-size: 12.5px; gap: 4px; padding-inline: 4px}
  #mobileDetailBar #mobileDetailAdd svg {width: 17px}
}
@media (max-width: 830px) and (max-height: 675px) {
  .pd-frame {height: clamp(145px,34dvh,210px)}
}
`;
