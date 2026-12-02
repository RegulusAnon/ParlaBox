/* Parlabox — tiny offline DOM-to-PNG renderer (no external libraries).
 * Walks the rendered wikibox, reading real layout boxes from the browser, and repaints
 * backgrounds, borders, text and <canvas> elements onto a high-resolution canvas. */
(function () {
  'use strict';

  function isVisibleColor(c) {
    if (!c || c === 'transparent') return false;
    var m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return true;
    var p = m[1].split(/[ ,/]+/).filter(Boolean);
    return p.length < 4 || parseFloat(p[3]) > 0;
  }

  function drawBoxes(ctx, el, cs, skipBg) {
    var rects = el.getClientRects();
    var bg = cs.backgroundColor;
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      if (!r.width || !r.height) continue;
      if (!skipBg && isVisibleColor(bg)) {
        ctx.fillStyle = bg;
        ctx.fillRect(r.left, r.top, r.width, r.height);
      }
      var sides = [
        ['Top', function (w) { ctx.fillRect(r.left, r.top, r.width, w); }],
        ['Bottom', function (w) { ctx.fillRect(r.left, r.bottom - w, r.width, w); }],
        ['Left', function (w) { ctx.fillRect(r.left, r.top, w, r.height); }],
        ['Right', function (w) { ctx.fillRect(r.right - w, r.top, w, r.height); }]
      ];
      sides.forEach(function (sd) {
        var w = parseFloat(cs['border' + sd[0] + 'Width']) || 0;
        var st = cs['border' + sd[0] + 'Style'];
        var col = cs['border' + sd[0] + 'Color'];
        if (w > 0 && st !== 'none' && st !== 'hidden' && isVisibleColor(col)) {
          ctx.fillStyle = col;
          sd[1](w);
        }
      });
    }
  }

  function drawText(ctx, node) {
    var parent = node.parentElement;
    if (!parent) return;
    var cs = getComputedStyle(parent);
    if (cs.visibility === 'hidden') return;
    var text = node.nodeValue;
    if (!text || !/\S/.test(text)) return;
    ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    ctx.fillStyle = cs.color;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    var range = document.createRange();
    var re = /\S+/g, m;
    while ((m = re.exec(text))) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      var rects = range.getClientRects();
      if (!rects.length) continue;
      if (rects.length === 1) {
        paintWord(ctx, m[0], rects[0]);
      } else {
        // word broken across lines: paint per character
        for (var i = 0; i < m[0].length; i++) {
          range.setStart(node, m.index + i);
          range.setEnd(node, m.index + i + 1);
          var cr = range.getClientRects()[0];
          if (cr) paintWord(ctx, m[0][i], cr);
        }
      }
    }
    range.detach && range.detach();
  }

  function paintWord(ctx, word, r) {
    var mt = ctx.measureText(word);
    var asc = mt.fontBoundingBoxAscent, desc = mt.fontBoundingBoxDescent;
    if (asc == null || isNaN(asc)) {
      var size = parseFloat(ctx.font.match(/(\d+(?:\.\d+)?)px/) ? ctx.font.match(/(\d+(?:\.\d+)?)px/)[1] : 12);
      asc = size * 0.905; desc = size * 0.212;
    }
    var y = r.top + (r.height - (asc + desc)) / 2 + asc;
    // fit to the browser's measured width to keep identical spacing
    var w = mt.width;
    if (w > 0 && Math.abs(w - r.width) > 0.5 && Math.abs(w - r.width) / w < 0.25) {
      ctx.save();
      ctx.translate(r.left, 0);
      ctx.scale(r.width / w, 1);
      ctx.fillText(word, 0, y);
      ctx.restore();
    } else {
      ctx.fillText(word, r.left, y);
    }
  }

  function walk(ctx, el, root, skipRootBg) {
    if (el.nodeType === 3) { drawText(ctx, el); return; }
    if (el.nodeType !== 1) return;
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    drawBoxes(ctx, el, cs, el === root && skipRootBg);
    if (el.tagName === 'CANVAS') {
      var r = el.getBoundingClientRect();
      try { ctx.drawImage(el, r.left, r.top, r.width, r.height); } catch (e) { /* ignore */ }
      return;
    }
    if (el.tagName === 'IMG' && el.complete) {
      var ri = el.getBoundingClientRect();
      try { ctx.drawImage(el, ri.left, ri.top, ri.width, ri.height); } catch (e2) { /* ignore */ }
      return;
    }
    for (var c = el.firstChild; c; c = c.nextSibling) walk(ctx, c, root, skipRootBg);
  }

  /**
   * Render an element to a canvas.
   * opts: { scale: 2, background: '#ffffff' | null, margin: 0 }
   */
  function renderElement(el, opts) {
    opts = opts || {};
    var scale = opts.scale || 2;
    var margin = opts.margin || 0;
    var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    return ready.then(function () {
      var r = el.getBoundingClientRect();
      var W = Math.ceil(r.width + margin * 2), H = Math.ceil(r.height + margin * 2);
      var canvas = document.createElement('canvas');
      canvas.width = Math.ceil(W * scale);
      canvas.height = Math.ceil(H * scale);
      var ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      if (opts.background) {
        ctx.fillStyle = opts.background;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.translate(margin - r.left, margin - r.top);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      walk(ctx, el, el, !!opts.skipRootBg);
      return canvas;
    });
  }

  function canvasToBlob(canvas) {
    return new Promise(function (resolve, reject) {
      if (canvas.toBlob) canvas.toBlob(function (b) { b ? resolve(b) : reject(new Error('toBlob failed')); }, 'image/png');
      else {
        try {
          var bin = atob(canvas.toDataURL('image/png').split(',')[1]);
          var arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: 'image/png' }));
        } catch (e) { reject(e); }
      }
    });
  }

  window.WBPNG = { renderElement: renderElement, canvasToBlob: canvasToBlob };
})();
