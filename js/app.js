/* Parlabox — application logic */
(function () {
  'use strict';

  var I18N = window.WB_I18N, WB = window.WB, PRESETS = window.WB_PRESETS;
  var LANGS = ['pt', 'en', 'ru', 'fr', 'es'];
  var KINDS = ['party', 'federation', 'coalition', 'gov_bloc', 'opp_bloc', 'bloc', 'independent', 'other'];
  var STORE_KEY = 'wbParlEditor.state.v1', LANG_KEY = 'wbParlEditor.lang';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- storage (guarded) ---------- */
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  /* ---------- language ---------- */
  var lang = (function () {
    var saved = read(LANG_KEY);
    if (saved && I18N[saved]) return saved;
    var q = (location.search.match(/[?&]lang=(\w+)/) || [])[1];
    if (q && I18N[q]) return q;
    var nav = (navigator.language || 'pt').slice(0, 2).toLowerCase();
    return I18N[nav] ? nav : 'en';
  })();
  function t(k) { return (I18N[lang] && I18N[lang][k] != null) ? I18N[lang][k] : (I18N.en[k] != null ? I18N.en[k] : k); }
  function tf(k, vars) { return t(k).replace(/\{(\w+)\}/g, function (_, v) { return vars[v] != null ? vars[v] : ''; }); }

  /* ---------- state ---------- */
  var uid = 0;
  function newId() { uid += 1; return 'e' + Date.now().toString(36) + uid.toString(36); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function normalize(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.entities)) throw new Error('invalid');
    var base = clone(window.WB_BASE_SETTINGS);
    var s = data.settings || {};
    for (var k in base) if (s[k] === undefined) s[k] = base[k];
    s.sideColors = Object.assign({}, base.sideColors, s.sideColors || {});
    if (s.title === undefined) s.title = '';
    if (s.subtitle === undefined) s.subtitle = '';
    function fix(list, depth) {
      return list.filter(function (n) { return n && typeof n === 'object'; }).map(function (n) {
        return {
          id: n.id || newId(),
          name: String(n.name == null ? '' : n.name),
          abbr: String(n.abbr == null ? '' : n.abbr),
          color: WB.normHex(n.color, '#CCCCCC'),
          seats: Math.max(0, Math.floor(+n.seats || 0)),
          kind: KINDS.indexOf(n.kind) >= 0 ? n.kind : 'party',
          side: ['inherit', 'government', 'opposition', 'independent', 'other'].indexOf(n.side) >= 0 ? (depth === 0 && n.side === 'inherit' ? 'government' : n.side) : (depth === 0 ? 'government' : 'inherit'),
          children: fix(Array.isArray(n.children) ? n.children : [], depth + 1)
        };
      });
    }
    return { version: 1, settings: s, entities: fix(data.entities, 0) };
  }

  var state;
  (function init() {
    var saved = read(STORE_KEY);
    if (saved) { try { state = normalize(JSON.parse(saved)); } catch (e) { state = null; } }
    if (!state) state = normalize(clone(PRESETS[0].data));
  })();

  var collapsed = {};
  var saveTimer = null;
  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { store(STORE_KEY, JSON.stringify(state)); }, 300);
  }

  /* ---------- tree helpers ---------- */
  function find(id, list, parent) {
    list = list || state.entities;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return { node: list[i], list: list, index: i, parent: parent || null };
      var r = find(id, list[i].children, list[i]);
      if (r) return r;
    }
    return null;
  }
  function effectiveSide(id) {
    var chain = [];
    (function up(list, path) {
      for (var i = 0; i < list.length; i++) {
        var p = path.concat([list[i]]);
        if (list[i].id === id) { chain = p; return true; }
        if (up(list[i].children, p)) return true;
      }
      return false;
    })(state.entities, []);
    var side = 'government';
    chain.forEach(function (n) { if (n.side && n.side !== 'inherit') side = n.side; });
    return side;
  }
  function newParty(side) {
    var palette = ['#E4572E', '#1B4F9C', '#2BA84A', '#F2C14E', '#7E52A0', '#00A6D6', '#D7263D', '#FF9F1C', '#3A86FF', '#8D6E63'];
    var n = 0; (function count(l) { l.forEach(function (x) { n++; count(x.children); }); })(state.entities);
    return { id: newId(), name: t('e_new_party'), abbr: '', color: palette[n % palette.length], seats: 10, kind: 'party', side: side, children: [] };
  }

  /* ---------- i18n application ---------- */
  function optionList(sel, items, value) {
    sel.innerHTML = items.map(function (it) {
      return '<option value="' + WB.esc(it[0]) + '"' + (it[0] === value ? ' selected' : '') + '>' + WB.esc(it[1]) + '</option>';
    }).join('');
  }

  function applyI18n() {
    document.documentElement.lang = lang;
    document.title = t('app_title');
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-title]').forEach(function (el) { el.title = t(el.getAttribute('data-i18n-title')); });
    var s = state.settings;
    optionList($('#sel-view'), [['parties', t('view_parties')], ['grouped', t('view_grouped')], ['blocs', t('view_blocs')], ['sides', t('view_sides')]], s.view);
    optionList($('#sel-sort'), [['order', t('sort_order')], ['seats', t('sort_seats')]], s.sort);
    optionList($('#sel-label'), [['name', t('label_name')], ['abbr', t('label_abbr')], ['both', t('label_both')]], s.label);
    var tgt = $('#png-target').value || 'infobox';
    optionList($('#png-target'), [['infobox', t('x_target_infobox')], ['table', t('x_target_table')], ['both', t('x_target_both')]], tgt);
    var bg = $('#png-bg').value || 'white';
    optionList($('#png-bg'), [['white', t('x_bg_white')], ['transparent', t('x_bg_transparent')]], bg);
    var ps = $('#preset-select');
    ps.innerHTML = '<option value="">' + WB.esc(t('file_preset_choose')) + '</option>' +
      PRESETS.map(function (p, i) { return '<option value="' + i + '">' + WB.esc(p.label) + '</option>'; }).join('');
    $('#btn-png').title = t('x_png');
    renderTree();
    renderPreview();
  }

  function buildLangSelect() {
    optionList($('#lang-select'), LANGS.map(function (l) { return [l, window.WB_LANG_NAMES[l]]; }), lang);
    $('#lang-select').addEventListener('change', function (e) {
      lang = e.target.value; store(LANG_KEY, lang); applyI18n();
    });
  }

  /* ---------- settings bindings ---------- */
  function getPath(obj, path) { return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj); }
  function setPath(obj, path, v) {
    var ks = path.split('.'), o = obj;
    for (var i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = {}; o = o[ks[i]]; }
    o[ks[ks.length - 1]] = v;
  }

  function buildColorPairs() {
    $$('.color-pair').forEach(function (box) {
      var key = box.getAttribute('data-color');
      box.innerHTML = '<input type="color" data-cset="' + key + '" aria-label="color"><input type="text" maxlength="7" data-cset="' + key + '" aria-label="hex">';
    });
  }

  function syncSettingsUI() {
    var s = state.settings;
    $$('[data-set]').forEach(function (el) {
      var v = getPath(s, el.getAttribute('data-set'));
      if (el.type === 'checkbox') el.checked = !!v;
      else if (el.tagName === 'SELECT') el.value = v;
      else el.value = v == null ? '' : v;
    });
    $$('[data-cset]').forEach(function (el) {
      el.value = WB.normHex(getPath(s, el.getAttribute('data-cset')), '#CCCCCC');
      if (el.type === 'color') el.value = el.value.toLowerCase();
    });
  }

  function bindSettings() {
    $('#editor').addEventListener('input', onSettingInput);
    $('#editor').addEventListener('change', onSettingInput);
    function onSettingInput(e) {
      var el = e.target;
      var key = el.getAttribute('data-set');
      if (key) {
        var v;
        if (el.type === 'checkbox') v = el.checked;
        else if (el.type === 'number') v = el.value === '' ? 0 : +el.value;
        else v = el.value;
        setPath(state.settings, key, v);
        changed();
        return;
      }
      var ck = el.getAttribute('data-cset');
      if (ck) {
        var val = el.value;
        if (el.type === 'text' && !/^#?[0-9a-f]{6}$/i.test(val.trim()) && !/^#?[0-9a-f]{3}$/i.test(val.trim())) {
          if (e.type === 'change') el.value = WB.normHex(getPath(state.settings, ck));
          return;
        }
        val = WB.normHex(val);
        setPath(state.settings, ck, val);
        $$('[data-cset="' + ck + '"]').forEach(function (o) { if (o !== el) o.value = o.type === 'color' ? val.toLowerCase() : val; });
        changed();
      }
    }
  }

  /* ---------- entity tree editor ---------- */
  function sel(field, value, items) {
    return '<select data-f="' + field + '" title="' + WB.esc(t('e_' + field)) + '" aria-label="' + WB.esc(t('e_' + field)) + '">' +
      items.map(function (it) { return '<option value="' + it[0] + '"' + (it[0] === value ? ' selected' : '') + '>' + WB.esc(it[1]) + '</option>'; }).join('') + '</select>';
  }

  function nodeHTML(n, depth) {
    var kids = n.children.length > 0;
    var sides = [['government', t('side_government')], ['opposition', t('side_opposition')], ['independent', t('side_independent')], ['other', t('side_other')]];
    if (depth > 0) sides.unshift(['inherit', t('side_inherit')]);
    var hex = WB.normHex(n.color);
    var esc = WB.esc;
    return '<div class="ent' + (collapsed[n.id] ? ' collapsed' : '') + '" data-id="' + n.id + '" style="--c:' + hex + '">' +
      '<div class="ent-row">' +
        '<button type="button" class="ent-tog' + (kids ? '' : ' blank') + '" data-act="toggle" title="' + esc(t('e_collapse')) + '" aria-label="' + esc(t('e_collapse')) + '">▾</button>' +
        '<input type="color" data-f="color" value="' + hex.toLowerCase() + '" title="' + esc(t('e_color')) + '" aria-label="' + esc(t('e_color')) + '">' +
        '<input type="text" class="ent-hex" data-f="color" maxlength="7" value="' + hex + '" title="' + esc(t('e_hex')) + '" aria-label="' + esc(t('e_hex')) + '">' +
        '<input type="text" class="ent-name" data-f="name" value="' + esc(n.name) + '" placeholder="' + esc(t('e_name')) + '" title="' + esc(t('e_name')) + '" aria-label="' + esc(t('e_name')) + '">' +
        '<input type="text" class="ent-abbr" data-f="abbr" value="' + esc(n.abbr) + '" placeholder="' + esc(t('e_abbr')) + '" title="' + esc(t('e_abbr')) + '" aria-label="' + esc(t('e_abbr')) + '">' +
        '<input type="number" class="ent-seats" data-f="seats" min="0" step="1" value="' + (kids ? WB.seatsOf(n) : n.seats) + '"' +
          (kids ? ' disabled title="' + esc(t('e_seats_auto')) + '"' : ' title="' + esc(t('e_seats')) + '"') + ' aria-label="' + esc(t('e_seats')) + '">' +
      '</div>' +
      '<div class="ent-row ent-meta">' +
        sel('kind', n.kind, KINDS.map(function (k) { return [k, t('kind_' + k)]; })) +
        sel('side', n.side, sides) +
        '<span class="ent-tools">' +
          '<button type="button" data-act="up" title="' + esc(t('e_up')) + '" aria-label="' + esc(t('e_up')) + '">↑</button>' +
          '<button type="button" data-act="down" title="' + esc(t('e_down')) + '" aria-label="' + esc(t('e_down')) + '">↓</button>' +
          '<button type="button" data-act="outdent" title="' + esc(t('e_outdent')) + '" aria-label="' + esc(t('e_outdent')) + '"' + (depth === 0 ? ' disabled' : '') + '>⇤</button>' +
          '<button type="button" data-act="indent" title="' + esc(t('e_indent')) + '" aria-label="' + esc(t('e_indent')) + '">⇥</button>' +
          '<button type="button" data-act="child" title="' + esc(t('e_add_child')) + '" aria-label="' + esc(t('e_add_child')) + '">＋</button>' +
          '<button type="button" class="del" data-act="remove" title="' + esc(t('e_remove')) + '" aria-label="' + esc(t('e_remove')) + '">✕</button>' +
        '</span>' +
      '</div>' +
      (kids ? '<div class="ent-kids">' + n.children.map(function (c) { return nodeHTML(c, depth + 1); }).join('') + '</div>' : '') +
    '</div>';
  }

  function renderTree() {
    var tree = $('#tree');
    tree.innerHTML = state.entities.length
      ? state.entities.map(function (n) { return nodeHTML(n, 0); }).join('')
      : '<div class="tree-empty">' + WB.esc(t('e_empty')) + '</div>';
    updateStatus();
  }

  function updateSums() {
    $$('#tree .ent').forEach(function (el) {
      var r = find(el.getAttribute('data-id'));
      if (r && r.node.children.length) {
        var inp = el.querySelector(':scope > .ent-row .ent-seats');
        if (inp) inp.value = WB.seatsOf(r.node);
      }
    });
    updateStatus();
  }

  function updateStatus() {
    var R = WB.compute(state);
    var st = $('#seat-status');
    var txt = tf('status_sum', { sum: R.sum, total: R.total });
    if (R.vacant > 0) txt += ' · ' + tf('status_vacant', { n: R.vacant });
    if (R.over) { txt = tf('status_over', { sum: R.sum, total: state.settings.totalSeats }); st.className = 'status warn'; }
    else st.className = 'status';
    st.textContent = txt;
  }

  function bindTree() {
    var tree = $('#tree');
    tree.addEventListener('input', onField);
    tree.addEventListener('change', onField);
    function onField(e) {
      var el = e.target, f = el.getAttribute('data-f');
      if (!f) return;
      var entEl = el.closest('.ent');
      var r = find(entEl.getAttribute('data-id'));
      if (!r) return;
      var n = r.node;
      if (f === 'color') {
        var v = el.value.trim();
        if (!/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) {
          if (e.type === 'change') el.value = n.color;
          return;
        }
        n.color = WB.normHex(v);
        entEl.style.setProperty('--c', n.color);
        $$(':scope > .ent-row [data-f="color"]', entEl).forEach(function (o) {
          if (o !== el) o.value = o.type === 'color' ? n.color.toLowerCase() : n.color;
        });
      } else if (f === 'seats') {
        n.seats = Math.max(0, Math.floor(+el.value || 0));
        updateSums();
      } else if (f === 'side' || f === 'kind') {
        n[f] = el.value;
      } else {
        n[f] = el.value;
      }
      changed(true);
    }

    tree.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var entEl = btn.closest('.ent');
      var id = entEl.getAttribute('data-id');
      var r = find(id);
      if (!r) return;
      var act = btn.getAttribute('data-act');
      var L = r.list, i = r.index, n = r.node;
      switch (act) {
        case 'toggle':
          collapsed[id] = !collapsed[id];
          entEl.classList.toggle('collapsed', !!collapsed[id]);
          return;
        case 'up':
          if (i > 0) { L.splice(i, 1); L.splice(i - 1, 0, n); }
          break;
        case 'down':
          if (i < L.length - 1) { L.splice(i, 1); L.splice(i + 1, 0, n); }
          break;
        case 'indent':
          if (i > 0) {
            var prev = L[i - 1];
            L.splice(i, 1);
            if (!prev.children.length && n.side === prev.side) n.side = 'inherit';
            prev.children.push(n);
            collapsed[prev.id] = false;
          }
          break;
        case 'outdent':
          if (r.parent) {
            var side = effectiveSide(id);
            var pr = find(r.parent.id);
            L.splice(i, 1);
            pr.list.splice(pr.index + 1, 0, n);
            if (!pr.parent && n.side === 'inherit') n.side = side;
          }
          break;
        case 'child':
          n.children.push(newParty('inherit'));
          collapsed[id] = false;
          break;
        case 'remove':
          if (n.children.length && !confirm(t('e_confirm_remove'))) return;
          L.splice(i, 1);
          break;
      }
      renderTree();
      changed();
    });

    $('#add-entity').addEventListener('click', function () {
      state.entities.push(newParty('government'));
      renderTree();
      changed();
      var last = $('#tree > .ent:last-child .ent-name');
      if (last) { last.focus(); last.select(); }
    });
  }

  /* ---------- preview ---------- */
  var raf = null;
  function changed(fromTree) {
    persist();
    if (!fromTree) updateStatus();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () { raf = null; renderPreview(); });
  }

  var lastGeo = null, lastR = null;
  function renderPreview() {
    var R = WB.compute(state);
    lastR = R;
    $('#wb-infobox').innerHTML = WB.infoboxHTML(state, R, t, lang);
    $('#wb-table').innerHTML = state.settings.showTable ? WB.tableHTML(state, R, t, lang) : '';
    var holder = $('#wb-infobox [data-wb-hemicycle]');
    lastGeo = WB.hemicycle(R.units, R.vacant, state.settings.vacantColor);
    if (holder) {
      var w = Math.max(120, Math.floor(holder.clientWidth || 240));
      var cv = document.createElement('canvas');
      cv.setAttribute('role', 'img');
      cv.setAttribute('aria-label', t('w_composition'));
      cv.style.width = w + 'px';
      WB.drawHemicycle(cv, lastGeo, R.total, state.settings.showHemiTotal, w, 4);
      holder.appendChild(cv);
    }
  }

  /* ---------- exports ---------- */
  function slug() {
    var s = (state.settings.title || 'wikibox').normalize ? (state.settings.title || 'wikibox').normalize('NFD').replace(/[̀-ͯ]/g, '') : (state.settings.title || 'wikibox');
    s = s.replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);
    return s || 'wikibox';
  }

  function download(blob, name) {
    var a = document.createElement('a');
    var url = URL.createObjectURL(blob);
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  }

  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  function exportPNG() {
    var target = $('#png-target').value;
    var scale = +$('#png-scale').value || 2;
    var transparent = $('#png-bg').value === 'transparent';
    var el, opts = { scale: scale };
    if (target === 'table' && state.settings.showTable) el = $('#wb-table').firstElementChild;
    else if (target === 'both' && state.settings.showTable) el = $('#stage');
    else el = $('#wb-infobox').firstElementChild;
    if (!el) return;
    if (el.id === 'stage') { opts.skipRootBg = transparent; opts.background = transparent ? null : '#ffffff'; }
    else { opts.background = transparent ? null : '#ffffff'; opts.margin = transparent ? 0 : 0; }
    var btn = $('#btn-png'); btn.disabled = true;
    WBPNG.renderElement(el, opts).then(WBPNG.canvasToBlob).then(function (blob) {
      download(blob, slug() + (target === 'table' ? '_table' : target === 'both' ? '_full' : '_infobox') + '.png');
      toast(t('x_png_done'));
    }).catch(function (err) {
      console.error(err); toast(t('x_png_fail'));
    }).then(function () { btn.disabled = false; });
  }

  function cleanClone(mode) {
    var stage = $('#stage').cloneNode(true);
    var srcCanvas = $('#wb-infobox canvas');
    var hemi = stage.querySelector('[data-wb-hemicycle]');
    if (hemi) {
      hemi.removeAttribute('data-wb-hemicycle');
      hemi.innerHTML = '';
      if (mode === 'wiki') {
        hemi.style.lineHeight = '1.5em';
        hemi.textContent = '[[File:' + (state.settings.svgName || 'Parliament_diagram.svg') + '|' + Math.round(srcCanvas ? srcCanvas.getBoundingClientRect().width : 240) + 'px]]';
      } else if (srcCanvas) {
        var img = document.createElement('img');
        img.src = srcCanvas.toDataURL('image/png');
        img.alt = t('w_composition');
        img.width = Math.round(srcCanvas.getBoundingClientRect().width);
        img.height = Math.round(srcCanvas.getBoundingClientRect().height);
        img.style.cssText = 'width:' + img.width + 'px;height:' + img.height + 'px;';
        hemi.appendChild(img);
      }
    }
    var parts = [];
    var ib = stage.querySelector('#wb-infobox > table');
    var tb = stage.querySelector('#wb-table > table');
    if (ib) parts.push(ib.outerHTML);
    if (tb) parts.push(tb.outerHTML);
    return parts;
  }

  function prettyRows(html) {
    return html.replace(/<\/tr>/g, '</tr>\n').replace(/<tbody>/g, '\n<tbody>\n').replace(/<\/tbody>/g, '</tbody>\n').replace(/<\/caption>/g, '</caption>\n');
  }

  var modalFile = null;
  function openModal(title, hint, code, fileName, mime) {
    $('#modal-title').textContent = title;
    $('#modal-hint').textContent = hint || '';
    $('#modal-hint').hidden = !hint;
    $('#modal-code').value = code;
    modalFile = { name: fileName, mime: mime };
    $('#modal').hidden = false;
    $('#modal-code').focus();
    $('#modal-code').setSelectionRange(0, 0);
  }

  function exportHTML() {
    var parts = cleanClone('web');
    var doc = '<!DOCTYPE html>\n<html lang="' + lang + '">\n<head>\n<meta charset="utf-8">\n<title>' + WB.esc(state.settings.title) + '</title>\n</head>\n' +
      '<body style="margin:16px;background:#ffffff;color:#202122;font-family:sans-serif;font-size:14px;">\n' +
      '<!-- Parlabox · Powered by Patheon Team -->\n' +
      parts.map(function (p) { return '<div style="display:inline-block;vertical-align:top;margin:0 24px 24px 0;">\n' + prettyRows(p) + '\n</div>'; }).join('\n') +
      '\n</body>\n</html>\n';
    openModal(t('x_html_title'), '', doc, slug() + '.html', 'text/html');
  }

  function exportWiki() {
    var parts = cleanClone('wiki');
    var out = [];
    if (parts[0]) out.push('<!-- Infobox -->\n<div style="float:right;clear:right;margin:0.5em 0 0.5em 1em;">\n' + prettyRows(parts[0]) + '</div>');
    if (parts[1]) out.push('<!-- ' + t('w_composition') + ' -->\n' + prettyRows(parts[1]));
    var code = out.join('\n\n').replace(/\n{2,}(?=<t[rdh])/g, '\n');
    openModal(t('x_wiki_title'), state.settings.showHemicycle ? t('x_wiki_hint') : '', code, slug() + '.wiki.txt', 'text/plain');
  }

  function exportSVG() {
    if (!lastGeo || !lastR) return;
    var svg = WB.hemicycleSVG(lastGeo, lastR.total, state.settings.showHemiTotal);
    var name = (state.settings.svgName || slug() + '.svg').replace(/^(File|Arquivo|Ficheiro|Файл|Fichier|Archivo):/i, '');
    if (!/\.svg$/i.test(name)) name += '.svg';
    download(new Blob([svg], { type: 'image/svg+xml' }), name);
  }

  function bindExports() {
    $('#btn-png').addEventListener('click', exportPNG);
    $('#btn-html').addEventListener('click', exportHTML);
    $('#btn-wiki').addEventListener('click', exportWiki);
    $('#btn-svg').addEventListener('click', exportSVG);
    $('#modal-close').addEventListener('click', function () { $('#modal').hidden = true; });
    $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal') $('#modal').hidden = true; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('#modal').hidden = true; });
    $('#modal-copy').addEventListener('click', function () {
      var ta = $('#modal-code');
      var done = function () { toast(t('x_copied')); };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(ta.value).then(done, function () { ta.select(); document.execCommand('copy'); done(); });
      } else { ta.removeAttribute('readonly'); ta.select(); document.execCommand('copy'); ta.setAttribute('readonly', ''); done(); }
    });
    $('#modal-download').addEventListener('click', function () {
      if (!modalFile) return;
      download(new Blob([$('#modal-code').value], { type: modalFile.mime + ';charset=utf-8' }), modalFile.name);
    });
  }

  /* ---------- file ---------- */
  function loadState(data) {
    state = normalize(data);
    collapsed = {};
    syncSettingsUI();
    renderTree();
    changed();
  }

  function bindFile() {
    $('#btn-save').addEventListener('click', function () {
      var data = clone(state);
      (function strip(l) { l.forEach(function (n) { delete n.id; strip(n.children); }); })(data.entities);
      data.generator = 'Parlabox — Powered by Patheon Team';
      download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), slug() + '.json');
    });
    $('#btn-load').addEventListener('click', function () { $('#file-input').click(); });
    $('#file-input').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try { loadState(JSON.parse(rd.result)); toast(t('file_loaded')); }
        catch (err) { toast(t('file_invalid')); }
        e.target.value = '';
      };
      rd.readAsText(f);
    });
    $('#btn-new').addEventListener('click', function () {
      if (!confirm(t('file_confirm_new'))) return;
      var s = clone(window.WB_BASE_SETTINGS);
      s.title = t('default_title'); s.subtitle = '';
      state = { version: 1, settings: s, entities: [] };
      state.entities.push(newParty('government'));
      loadState(state);
    });
    $('#preset-select').addEventListener('change', function (e) {
      var i = e.target.value;
      if (i === '') return;
      if (confirm(t('file_confirm_preset'))) loadState(clone(PRESETS[+i].data));
      e.target.value = '';
    });
  }

  /* ---------- re-draw hemicycle on resize (width may change with layout) ---------- */
  var rz = null;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(renderPreview, 150); });

  /* ---------- boot ---------- */
  buildLangSelect();
  buildColorPairs();
  syncSettingsUI();
  bindSettings();
  bindTree();
  bindExports();
  bindFile();
  applyI18n();
})();
