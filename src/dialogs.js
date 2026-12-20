// The sheets and dialogs as HTML, and the pack sheet's helpers that the app's actions also use. No DOM: they read
// the same context as the views (see views.js).
import { d2n, localToday, newPack } from './logic.js';
import { PRODUCTS, GENERIC, CUSTOM, LIMITS, currentPill } from './pills.js';
import { SOURCE_DATE } from './catalog.js';
import { overlappingPack } from './checks.js';
import { icon } from './icons.js';
import { state, ui, T, unreadable, esc, regShort, pillName } from './views.js';

export const norm = v => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();   // search ignores case and accents
const BY_NAME = PRODUCTS.slice().sort((a, b) => a.name.localeCompare(b.name, 'it'));


// Regimen of the pack in the add/edit sheet: the pack being edited keeps its own, a new one follows the pill chosen in
// the settings. With more than one pill in the diary the sheet lets the user pick among them.
// "Another pill…" adds any pill from the full picker, kept in ui.addExtra until the sheet closes (a custom regimen
// typed there replaces the custom one of the diary for this pack).
const regOf = b => ({ pill: b.pill, active: b.active, off: b.off, pause: b.pause, period: b.period });
export const OTHER = '-other';   // value of the "Another pill…" option, never a pill id
const sheetOwn = () => (ui.editStart && state.blisters.find(b => b.start === ui.editStart)) || newPack(state, null);
export const sheetIds = () => [...new Set([sheetOwn().pill, ...state.blisters.map(b => b.pill), state.settings.pill])];
function regFor(id) {
  const own = sheetOwn();
  const extra = ui.addExtra.find(r => r.pill === id);
  if (extra) return regOf(extra);
  return regOf(id === own.pill ? own : id === state.settings.pill ? newPack(state, null) : state.blisters.find(b => b.pill === id));
}
export function sheetReg() {
  const f = document.getElementById('add-pill'), id = f && f.value !== OTHER ? f.value : ui.addDraft ? ui.addDraft.sel : sheetOwn().pill;
  return regFor(id);
}
// The placebo or break outcome of the pack in the sheet; pills without days off have nothing to choose.
export const outField = (reg, sel) => (reg.off ? `<fieldset class="seg" id="add-out"><legend>${T.offLegend(reg.pause)}</legend><div class="seg-row">${
  [['placebo', T.optTaken(reg.pause)], ['skip', T.optSkipped(reg.pause)], ['open', T.optOpen]].map(([v, l]) =>
    `<label><input type="radio" name="add-out" value="${v}"${v === sel ? ' checked' : ''}><span class="seg-in">${icon('check')}${l}</span></label>`).join('')}</div></fieldset>`
  : '<div id="add-out"></div>');

// Gentle warning under the date in the pack sheet: a start before the active pills of another pack are over is almost always a typo.
export function overlapWarn(v) {
  const o = overlappingPack(state.blisters, v, ui.editStart, sheetReg().active);
  return o ? `${icon('info')}<span>${T.overlapWarn(T.fmtFull(d2n(o)))}</span>` : '';
}

export function dialogView(m) {
  if (ui.dialog === 'add') {
    const cur = ui.editStart && state.blisters.find(b => b.start === ui.editStart), reg = sheetReg(), d = ui.addDraft;
    const ids = [...new Set([...sheetIds(), ...ui.addExtra.map(r => r.pill)])];
    const pillSel = `<label class="field"><span>${T.pill}</span><select class="input" id="add-pill" data-prev="${esc(reg.pill)}">${ids.map(id =>
      `<option value="${esc(id)}"${id === reg.pill ? ' selected' : ''}>${esc(pillName(id, regFor(id)))}</option>`).join('')}<option value="${OTHER}">${T.otherPill}</option></select></label>`;
    const date = d ? d.date : cur ? cur.start : '';
    const sel = d && d.out ? d.out : !cur ? 'placebo' : cur.placebo === true ? 'placebo' : cur.placebo === false ? 'skip' : 'open';
    return `<dialog id="dlg" class="sheet" aria-labelledby="dlg-t"><div><div class="handle"></div><div class="dlg-body">
      <h2 id="dlg-t" class="headline-s">${cur ? T.editTitle : T.addTitle}</h2>
      <label class="field"><span>${T.firstPill}</span><input type="date" class="input" id="add-date" max="${localToday()}"${date ? ` value="${esc(date)}"` : ''}></label>
      <p class="dlg-warn" id="add-warn" aria-live="polite">${overlapWarn(date)}</p>
      ${pillSel}${outField(reg, sel)}
      <p class="dlg-err" id="dlg-err" role="alert" hidden></p>
      <div class="actions-end"><button class="btn text" data-a="closeDialog">${T.cancel}</button><button class="btn filled" data-a="addSave">${cur ? T.save : T.add}</button></div>
    </div></div></dialog>`;
  }
  if (ui.dialog === 'pill') {
    // Opened from the pack sheet, the picker chooses the pill of that pack only.
    const forPack = ui.pickFor === 'pack', cur = forPack ? ui.addDraft.sel : state.settings.pill;
    const row = p => `<li data-q="${esc(norm(`${p.name || ''} ${(p.ingredients || []).join(' ')}`))}"><button class="li pick-row" data-a="pillPick" data-id="${esc(p.id)}"${p.id === cur ? ' aria-current="true"' : ''}>
      <span><span class="li-h">${esc(pillName(p.id, p))}</span><span class="li-s">${p.name ? `${regShort(p)} · ${T.typeShort[p.type]}` : T.regLong(p.active, p.off, p.pause)}</span></span>${p.id === cur ? `<span class="av primary">${icon('check')}</span>` : ''}</button></li>`;
    const extra = forPack && ui.addExtra.find(r => r.pill === CUSTOM);
    const c = extra || state.settings.custom || { active: 21, off: 7, pause: true };
    return `<dialog id="dlg" class="sheet" aria-labelledby="dlg-t"><div><div class="handle"></div><div class="dlg-body">
      <h2 id="dlg-t" class="headline-s" tabindex="-1" autofocus>${forPack ? T.pickPackTitle : T.pickTitle}</h2>
      ${forPack ? `<p class="body-m muted">${esc(T.pickPackWhy(pillName(state.settings.pill, newPack(state, null))))}</p>` : ''}
      <label class="field"><span>${T.pickSearch}</span><input type="search" class="input" id="pill-q" autocomplete="off" spellcheck="false"></label>
      <ul class="list" id="pill-list">${BY_NAME.map(row).join('')}</ul>
      <p class="body-m muted" id="pill-none" hidden>${T.pickNone}</p>
      <h3 class="title-m">${T.pickGeneric}</h3><p class="body-m muted">${T.pickGenericWhy}</p>
      <ul class="list">${GENERIC.map(row).join('')}</ul>
      <h3 class="title-m">${T.customTitle}</h3>
      <div class="row cu"><label class="field"><span>${T.customActive}</span><input type="number" inputmode="numeric" class="input" id="cu-a" min="${LIMITS.active[0]}" max="${LIMITS.active[1]}" value="${c.active}"></label>
        <label class="field"><span>${T.customOff}</span><input type="number" inputmode="numeric" class="input" id="cu-o" min="${LIMITS.off[0]}" max="${LIMITS.off[1]}" value="${c.off}"></label></div>
      <fieldset class="seg"><legend>${T.customPause}</legend><div class="seg-row two">${[['placebo', T.customPlacebo], ['break', T.customBreak]].map(([v, l]) =>
        `<label><input type="radio" name="cu-p" value="${v}"${(v === 'break') === c.pause ? ' checked' : ''}><span class="seg-in">${icon('check')}${l}</span></label>`).join('')}</div></fieldset>
      <div class="row"><button class="btn tonal" data-a="customUse">${cur === CUSTOM ? icon('check') : ''}${T.customUse}</button></div>
      <p class="dlg-err" id="dlg-err" role="alert" hidden></p>
      <div class="actions-end"><button class="btn text" data-a="closeDialog">${T.cancel}</button></div>
    </div></div></dialog>`;
  }
  if (ui.dialog === 'info') {
    // Type, ingredients and regimen for every pill; bleeding and the missed-pill window only as the leaflet of a listed
    // pill states them. The disclaimer is always shown.
    const p = m ? m.pill : currentPill(state.settings), listed = !!p.fi;
    const rows = [
      p.type && [T.infoType, T.typeName[p.type] + (p.multi ? ', ' + T.multi : '')],
      p.ingredients && [T.infoIngr, p.ingredients.map(i => T.ingr[i] || i.toLowerCase()).join(', ')],
      [T.infoReg, T.regLong(p.active, p.off, p.pause)],
      listed && p.bleed && [T.infoCycle, T.bleed[p.bleed](p.pause)],
      listed && p.window && [T.infoMissed, T.window(p.window)],
    ].filter(Boolean);
    return `<dialog id="dlg" class="sheet" aria-labelledby="dlg-t"><div><div class="handle"></div><div class="dlg-body">
      <h2 id="dlg-t" class="headline-s" tabindex="-1" autofocus>${esc(pillName(p.id, p))}</h2>
      <dl class="info">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      ${!listed || !p.bleed || !p.window ? `<p class="body-m">${T.infoLeaflet}</p>` : ''}
      ${listed ? `<div><a class="btn tonal" href="${esc(p.fi)}" target="_blank" rel="noopener">${T.leaflet}</a></div>
      <p class="body-s muted">${T.leafletWhy} ${T.source(T.fmtFull(d2n(SOURCE_DATE)))}</p>` : ''}
      <p class="disclaimer body-m">${icon('info')}<span>${T.disclaimer}</span></p>
      <div class="actions-end"><button class="btn text" data-a="pillsOpen">${T.change}</button><button class="btn filled" data-a="closeDialog">${T.close}</button></div>
    </div></div></dialog>`;
  }
  if (ui.dialog === 'when') {
    const { id, custom } = ui.pending;
    return `<dialog id="dlg" class="dlg" aria-labelledby="dlg-t" aria-describedby="dlg-d"><div class="dlg-body">
      <h2 id="dlg-t" class="headline-s">${esc(T.whenTitle(pillName(id, custom)))}</h2>
      <p class="body-m muted" id="dlg-d">${T.whenWhy(T.fmtLong(d2n(state.blisters[state.blisters.length - 1].start)))}</p>
      <div class="choices"><button class="btn tonal wide" data-a="pillNext">${T.whenNext}</button><button class="btn tonal wide" data-a="pillNow">${T.whenNow}</button></div>
      <div class="actions-end"><button class="btn text" data-a="closeDialog">${T.cancel}</button></div>
    </div></dialog>`;
  }
  if (ui.dialog === 'del') {
    return `<dialog id="dlg" class="dlg" aria-labelledby="dlg-t"><div class="dlg-body">
      <h2 id="dlg-t" class="headline-s">${T.delTitle}</h2>
      <p class="body-m muted">${T.delWhy(T.fmtLong(d2n(ui.delStart)))}</p>
      <div class="actions-end"><button class="btn text" data-a="closeDialog">${T.cancel}</button><button class="btn filled danger" data-a="delYes">${icon('del')}${T.delete}</button></div>
    </div></dialog>`;
  }
  if (ui.dialog === 'backup') {
    const out = state.blisters.length ? `<p class="body-m muted">${T.backupCopyWhy}</p>
      <textarea id="backup-out" class="input" readonly aria-label="${T.backupAria}">${esc(JSON.stringify(state))}</textarea>
      <div class="row"><button class="btn tonal" data-a="copyBackup">${icon('contentCopy')}${T.copy}</button></div>
` : '';
    const lost = unreadable ? `<h3 class="title-m">${T.unreadableTitle}</h3>
      <p class="body-m muted">${T.unreadableWhy}</p>
      <textarea id="unreadable-out" class="input" readonly aria-label="${T.unreadableTitle}">${esc(unreadable)}</textarea>
      <div class="row" id="unr-ask"><button class="btn tonal" data-a="copyBackup" data-src="unreadable-out">${icon('contentCopy')}${T.copy}</button><button class="btn text" data-a="unreadableAsk">${T.delete}</button></div>
      <div class="row" id="unr-confirm" hidden><span class="body-m grow" id="unr-q">${T.unreadableQ}</span><button class="btn text" data-a="unreadableNo" aria-describedby="unr-q">${T.cancel}</button><button class="btn filled danger" data-a="unreadableYes">${icon('del')}${T.delete}</button></div>
` : '';
    return `<dialog id="dlg" class="sheet" aria-labelledby="dlg-t"><div><div class="handle"></div><div class="dlg-body">
      <h2 id="dlg-t" class="headline-s" tabindex="-1">${T.backup}</h2>${out}${lost}${out || lost ? `<h3 id="restore-t" class="title-m" tabindex="-1">${T.restore}</h3>` : ''}
      <p class="body-m muted">${T.restoreWhy}</p>
      <textarea id="backup-in" class="input" aria-label="${T.pasteAria}" placeholder='{"blisters":[...]}'></textarea>
      <p class="dlg-err" id="dlg-err" role="alert" hidden></p>
      <div class="row" id="imp-ask"><button class="btn outlined" data-a="importAsk">${icon('contentPaste')}${T.import}</button></div>
      <div class="row" id="imp-confirm" hidden><span class="body-m grow" id="imp-q">${T.replaceQ}</span><button class="btn text" data-a="importNo" aria-describedby="imp-q">${T.cancel}</button><button class="btn filled" data-a="importYes">${T.replace}</button></div>
      <div class="actions-end"><button class="btn text" data-a="closeDialog">${T.close}</button></div>
    </div></div></dialog>`;
  }
  return '';
}

