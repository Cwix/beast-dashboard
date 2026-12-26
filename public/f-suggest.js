'use strict';
FEAT.suggest = (() => {
  const used = new Set();
  const TAB = '   ⇥ Tab';

  const queued = name => !!(PENDING[name] || []).length || (S.claude?.schedule || []).some(j => j.session === name && j.whenFree && j.state === 'waiting');

  function offer(name, C) {
    const cl = claudeOf(name), lv = liveOf(name), s = lv && lv.suggestion;
    if (!S.settings?.promptSuggestions || !s || used.has(s.id)) return null;
    if (C.ta.value) { used.add(s.id); return null; }
    if (!cl || cl.mode !== 'chat' || isBusy(cl) || lv.stale || lv.state !== 'idle' || lv.turn || FEAT.quotes?.has(name)) return null;
    return (lv.inbox || []).length || queued(name) || requests(name, () => {}).length ? null : s;
  }

  function take(C, s) {
    if (C.ta.value) return;
    used.add(s.id);
    C.ta.value = s.text;
    C.grow();
    C.ta.focus();
  }

  function onTab(ev, C) {
    if (!C.hint || C.ta.value || ev.key !== 'Tab' || ev.shiftKey || ev.altKey || ev.ctrlKey || ev.metaKey || ev.isComposing) return;
    ev.preventDefault();
    take(C, C.hint.s);
  }

  function hint(C, s) {
    const { ta } = C;
    if (ta.disabled) return;
    if (C.hint && ta.placeholder === C.hint.text) ta.placeholder = C.hint.own;
    C.hint = s && { s, own: ta.placeholder, text: s.text + TAB };
    ta.classList.toggle('sughint', !!s);
    if (!s) return;
    ta.placeholder = C.hint.text;
    if (C.tabbed) return;
    C.tabbed = true;
    ta.addEventListener('keydown', ev => onTab(ev, C));
  }

  function sync(C) {
    const box = C && C.el.closest('[data-chat]'); if (!box) return;
    const s = offer(box.dataset.chat, C);
    if (!IS_PHONE) { hint(C, s); return; }
    const old = C.el.querySelector(':scope > .sugline');
    if (old ? s && old.dataset.id === s.id : !s) return;
    const sc = box.querySelector('.cscroll'), stuck = sc && following(sc);
    old?.remove();
    if (s) C.el.querySelector(':scope > .cfield').before(h('button', { type: 'button', class: 'sugline', 'data-id': s.id, title: s.text, onmousedown: ev => ev.preventDefault(), onclick: () => take(C, s) }, s.text));
    if (stuck) sc.scrollTop = sc.scrollHeight;
  }

  const inBox = box => sync(box.querySelector(':scope > .cbox2')?._c);

  return {
    composerShown: inBox,
    boxChanged: el => sync(el._c),
    onState() { for (const el of document.querySelectorAll('[data-chat] > .cbox2')) sync(el._c); },
  };
})();
