/* Parlabox — model helpers + Wikipedia-style HTML generation + hemicycle */
(function () {
  'use strict';

  var WB = {};
  var SIDES = ['government', 'opposition', 'independent', 'other'];
  var SIDE_TERM = { government: 'w_government', opposition: 'w_opposition', independent: 'w_independents', other: 'w_others' };
  WB.SIDES = SIDES;

  /* Wikipedia palette */
  var C = {
    boxBg: '#f8f9fa',
    boxBorder: '#a2a9b1',
    text: '#000',
    bodyText: '#202122',
    link: '#0645ad',
    thBg: '#eaecf0',
    barFill: '#CCCCCC',
    barBorder: '#AAAAAA'
  };
  WB.COLORS = C;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  WB.esc = esc;

  function normHex(h, fallback) {
    h = String(h || '').trim();
    if (/^#?[0-9a-f]{3}$/i.test(h)) {
      h = h.replace('#', '');
      return '#' + h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    }
    if (/^#?[0-9a-f]{6}$/i.test(h)) return '#' + h.replace('#', '').toUpperCase();
    return fallback || '#CCCCCC';
  }
  WB.normHex = normHex;

  function luminance(hex) {
    hex = normHex(hex);
    var rgb = [1, 3, 5].map(function (i) {
      var v = parseInt(hex.substr(i, 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }
  WB.textOn = function (hex) { return luminance(hex) > 0.5 ? '#000' : '#fff'; };

  function hasKids(n) { return n.children && n.children.length > 0; }
  function seatsOf(n) {
    if (hasKids(n)) return n.children.reduce(function (a, c) { return a + seatsOf(c); }, 0);
    var v = Math.floor(+n.seats || 0);
    return v > 0 ? v : 0;
  }
  WB.seatsOf = seatsOf;
  WB.hasKids = hasKids;

  function sideOf(n, parentSide) {
    if (!n.side || n.side === 'inherit') return parentSide || 'other';
    return n.side;
  }

  function sorted(list, sort) {
    var a = list.slice();
    if (sort === 'seats') a.sort(function (x, y) { return seatsOf(y) - seatsOf(x); });
    return a;
  }

  function fmtNum(n, lang) {
    try { return Number(n).toLocaleString(lang); } catch (e) { return String(n); }
  }
  function fmtPct(v, lang) {
    try {
      return Number(v).toLocaleString(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
    } catch (e) { return v.toFixed(2) + '%'; }
  }

  /* ---------- computation ---------- */
  WB.compute = function (state) {
    var s = state.settings;
    var ents = state.entities || [];
    var sum = ents.reduce(function (a, n) { return a + seatsOf(n); }, 0);
    var override = Math.floor(+s.totalSeats || 0);
    var over = override > 0 && sum > override;
    var total = override > 0 ? Math.max(override, sum) : sum;
    var vacant = total - sum;
    var majority = total > 0 ? Math.floor(total / 2) + 1 : 0;

    // annotated tree
    function annotate(list, parentSide, depth) {
      return sorted(list, s.sort).map(function (n) {
        var side = sideOf(n, parentSide);
        return {
          src: n,
          name: n.name || '',
          abbr: n.abbr || '',
          color: normHex(n.color),
          seats: seatsOf(n),
          side: side,
          depth: depth,
          kids: hasKids(n) ? annotate(n.children, side, depth + 1) : []
        };
      });
    }
    var tree = annotate(ents, null, 0);

    function leaves(list, out) {
      list.forEach(function (a) { if (a.kids.length) leaves(a.kids, out); else out.push(a); });
      return out;
    }

    var sides = SIDES.map(function (k) {
      var top = tree.filter(function (a) { return a.side === k; });
      return {
        key: k,
        color: normHex(s.sideColors && s.sideColors[k], '#999999'),
        seats: top.reduce(function (acc, a) { return acc + a.seats; }, 0),
        top: top
      };
    }).filter(function (x) { return x.top.length > 0; });

    var units;
    if (s.view === 'blocs') units = tree.slice();
    else if (s.view === 'sides') units = sides.map(function (x) { return { name: x.key, side: x.key, color: x.color, seats: x.seats, isSide: true }; });
    else {
      units = leaves(tree, []);
      if (s.view === 'parties' && s.sort === 'seats') units.sort(function (x, y) { return y.seats - x.seats; });
    }
    units = units.filter(function (u) { return u.seats > 0; });

    return { sum: sum, total: total, vacant: vacant, majority: majority, over: over, tree: tree, sides: sides, units: units, leaves: leaves(tree, []) };
  };

  /* ---------- hemicycle geometry ---------- */
  WB.hemicycle = function (units, vacant, vacantColor) {
    var colors = [];
    units.forEach(function (u) { for (var i = 0; i < u.seats; i++) colors.push(u.color); });
    for (var v = 0; v < vacant; v++) colors.push(normHex(vacantColor, '#CCCCCC'));
    var n = colors.length;
    if (!n) return { seats: [], dot: 0.1, inner: 0.4 };

    var inner = 0.4;
    var rows = n <= 4 ? 1 : Math.max(1, Math.round(Math.sqrt(n * 2 * (1 - inner) / (Math.PI * (1 + inner)))));
    var radii, counts;
    for (;;) {
      radii = [];
      for (var i = 0; i < rows; i++) radii.push(rows === 1 ? 0.75 : inner + (1 - inner) * i / (rows - 1));
      var sumR = radii.reduce(function (a, b) { return a + b; }, 0);
      counts = radii.map(function (r) { return Math.round(n * r / sumR); });
      var diff = n - counts.reduce(function (a, b) { return a + b; }, 0);
      var k = rows - 1;
      while (diff !== 0) {
        counts[k] += diff > 0 ? 1 : -1;
        diff += diff > 0 ? -1 : 1;
        k = (k - 1 + rows) % rows;
      }
      if (rows === 1 || counts.every(function (c) { return c >= 2; })) break;
      rows--;
    }
    var rowGap = rows > 1 ? (1 - inner) / (rows - 1) : 0.5;
    var arcGap = Infinity;
    radii.forEach(function (r, i) {
      if (counts[i] > 1) arcGap = Math.min(arcGap, Math.PI * r / (counts[i] - 1));
    });
    var dot = Math.min(rowGap, arcGap === Infinity ? 0.5 : arcGap) * 0.42;
    dot = Math.min(dot, 0.16);

    var pts = [];
    radii.forEach(function (r, i) {
      var c = counts[i];
      for (var j = 0; j < c; j++) {
        var th = c === 1 ? Math.PI / 2 : Math.PI * (1 - j / (c - 1));
        pts.push({ th: th, r: r, x: r * Math.cos(th), y: r * Math.sin(th) });
      }
    });
    pts.sort(function (a, b) { return (b.th - a.th) || (a.r - b.r); });
    pts.forEach(function (p, i) { p.color = colors[i]; });
    return { seats: pts, dot: dot, inner: rows === 1 ? 0.5 : inner };
  };

  WB.drawHemicycle = function (canvas, geo, total, showTotal, cssWidth, ratio) {
    ratio = ratio || 4;
    var d = geo.dot || 0.1;
    var uw = 2 * (1 + d) + 0.04, uh = 1 + 2 * d + 0.04;
    var cssH = Math.round(cssWidth * uh / uw);
    canvas.width = Math.round(cssWidth * ratio);
    canvas.height = Math.round(cssH * ratio);
    canvas.style.width = cssWidth + 'px';
    canvas.style.height = cssH + 'px';
    var ctx = canvas.getContext('2d');
    var k = canvas.width / uw;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    geo.seats.forEach(function (p) {
      ctx.beginPath();
      ctx.arc((p.x + 1 + d + 0.02) * k, (1 + d + 0.02 - p.y) * k, d * k, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.lineWidth = Math.max(0.5, d * k * 0.08);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.stroke();
    });
    if (showTotal && total > 0) {
      var fs = Math.max(10, geo.inner * k * 0.55);
      ctx.fillStyle = '#000';
      ctx.font = 'bold ' + fs + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(String(total), (1 + d + 0.02) * k, (1 + d + 0.02) * k);
    }
    return cssH;
  };

  WB.hemicycleSVG = function (geo, total, showTotal) {
    var d = geo.dot || 0.1;
    var W = 360, uw = 2 * (1 + d) + 0.04, uh = 1 + 2 * d + 0.04;
    var k = W / uw, H = Math.round(uh * k);
    var out = ['<?xml version="1.0" encoding="UTF-8"?>',
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">',
      '<!-- Generated by Parlabox -->', '<g stroke="#000" stroke-opacity="0.25" stroke-width="' + (d * k * 0.08).toFixed(2) + '">'];
    geo.seats.forEach(function (p) {
      out.push('<circle cx="' + ((p.x + 1 + d + 0.02) * k).toFixed(2) + '" cy="' + ((1 + d + 0.02 - p.y) * k).toFixed(2) + '" r="' + (d * k).toFixed(2) + '" fill="' + p.color + '"/>');
    });
    out.push('</g>');
    if (showTotal && total > 0) {
      out.push('<text x="' + ((1 + d + 0.02) * k).toFixed(2) + '" y="' + ((1 + d + 0.02) * k).toFixed(2) + '" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="' + Math.max(10, geo.inner * k * 0.55).toFixed(1) + '">' + total + '</text>');
    }
    out.push('</svg>');
    return out.join('\n');
  };

  /* ---------- HTML pieces (all inline styles so exports match the preview) ---------- */
  function legendBox(color) {
    return '<span style="display:inline-block;width:0.95em;height:0.95em;margin-right:0.35em;vertical-align:-0.12em;background-color:' + color + ';border:1px solid #a2a9b1;box-sizing:border-box;"></span>';
  }

  function nameHTML(u, s, forceName) {
    var label = s.label || 'name';
    var txt;
    if (forceName || !u.abbr) txt = u.name || u.abbr;
    else if (label === 'abbr') txt = u.abbr;
    else if (label === 'both') txt = u.name + ' (' + u.abbr + ')';
    else txt = u.name;
    txt = esc(txt);
    return s.links ? '<span style="color:' + C.link + ';">' + txt + '</span>' : txt;
  }

  function compBar(seats, total, color, width, lang) {
    var pct = total > 0 ? seats / total * 100 : 0;
    return '<div style="display:flex;align-items:center;white-space:nowrap;">' +
      '<div style="width:' + width + 'px;min-width:' + width + 'px;height:1.1em;border:1px solid ' + C.barBorder + ';background-color:transparent;box-sizing:border-box;">' +
      '<div style="width:' + pct.toFixed(3) + '%;height:100%;background-color:' + color + ';"></div></div>' +
      '<span style="padding-left:0.4em;font-size:90%;">' + fmtNum(seats, lang) + '&nbsp;/&nbsp;' + fmtNum(total, lang) + '</span></div>';
  }

  WB.infoboxHTML = function (state, R, t, lang) {
    var s = state.settings;
    var head = normHex(s.headerColor, '#A2A9B1');
    var headTxt = WB.textOn(head);
    var w = Math.max(14, Math.min(60, +s.boxWidth || 22));
    var thHeader = 'style="background-color:' + head + ';color:' + headTxt + ';text-align:center;font-weight:bold;padding:0.2em 0.4em;line-height:1.5em;"';
    var thLabel = 'style="text-align:left;vertical-align:top;font-weight:bold;padding:0.2em 0.6em 0.2em 0.2em;line-height:1.5em;white-space:nowrap;"';
    var td = 'style="vertical-align:top;text-align:left;padding:0.2em;line-height:1.5em;"';
    var full = 'colspan="2" style="text-align:center;padding:0.2em;line-height:1.5em;"';

    var h = [];
    h.push('<table class="infobox" style="border:1px solid ' + C.boxBorder + ';border-spacing:3px;background-color:' + C.boxBg + ';color:' + C.text + ';margin:0;padding:0.2em;font-family:sans-serif;font-size:88%;line-height:1.5em;width:' + w + 'em;box-sizing:content-box;border-collapse:separate;">');
    h.push('<tbody>');
    h.push('<tr><th colspan="2" style="font-size:125%;font-weight:bold;text-align:center;padding:0.2em;line-height:1.3em;">' + esc(s.title || t('default_title')) + '</th></tr>');
    if (s.subtitle) h.push('<tr><td ' + full + '>' + esc(s.subtitle) + '</td></tr>');
    h.push('<tr><th colspan="2" ' + thHeader + '>' + esc(t('w_structure')) + '</th></tr>');
    h.push('<tr><th scope="row" ' + thLabel + '>' + esc(t('w_seats')) + '</th><td ' + td + '>' + fmtNum(R.total, lang) + '</td></tr>');

    if (s.showHemicycle && R.total > 0) {
      h.push('<tr><td ' + full + '><div data-wb-hemicycle="1" style="text-align:center;line-height:0;"></div></td></tr>');
    }
    if (s.showBar && R.total > 0) {
      var segs = R.units.map(function (u) {
        var label = u.isSide ? t(SIDE_TERM[u.side]) : (u.name || u.abbr);
        return '<div title="' + esc(label + ': ' + u.seats) + '" style="flex:0 0 ' + (u.seats / R.total * 100).toFixed(4) + '%;height:100%;background-color:' + u.color + ';"></div>';
      }).join('');
      var maj = s.showMajority ? '<div style="position:absolute;top:0;left:' + (R.majority / R.total * 100).toFixed(3) + '%;width:0;height:100%;border-left:1px solid #000;"></div>' : '';
      h.push('<tr><td ' + full + '><div style="position:relative;display:flex;width:100%;height:20px;border:1px solid ' + C.barBorder + ';background-color:transparent;box-sizing:border-box;overflow:hidden;">' + segs + maj + '</div></td></tr>');
    }

    // political groups list
    var L = [];
    function line(u, depth, bold) {
      var pad = 1.3 + depth * 1.1;
      L.push('<div style="padding-left:' + pad.toFixed(2) + 'em;text-indent:-1.3em;line-height:1.5em;">' + legendBox(u.color) +
        (bold ? '<b>' + nameHTML(u, s) + '</b>' : nameHTML(u, s)) + ' (' + fmtNum(u.seats, lang) + ')</div>');
    }
    function sideHead(sd) {
      L.push('<div style="font-weight:bold;line-height:1.5em;' + (L.length ? 'margin-top:0.3em;' : '') + '">' + esc(t(SIDE_TERM[sd.key])) + ' (' + fmtNum(sd.seats, lang) + ')</div>');
    }
    function walk(list, depth) {
      list.forEach(function (a) {
        if (a.seats <= 0 && !a.kids.length) return;
        line(a, depth, a.kids.length > 0);
        if (a.kids.length) walk(a.kids, depth + 1);
      });
    }
    if (s.view === 'grouped') {
      R.sides.forEach(function (sd) { sideHead(sd); walk(sd.top, 0); });
    } else if (s.view === 'blocs') {
      R.sides.forEach(function (sd) { sideHead(sd); sd.top.forEach(function (a) { if (a.seats > 0) line(a, 0, false); }); });
    } else if (s.view === 'sides') {
      R.sides.forEach(function (sd) {
        L.push('<div style="padding-left:1.3em;text-indent:-1.3em;line-height:1.5em;">' + legendBox(sd.color) + esc(t(SIDE_TERM[sd.key])) + ' (' + fmtNum(sd.seats, lang) + ')</div>');
      });
    } else {
      R.units.forEach(function (u) { line(u, 0, false); });
    }
    if (R.vacant > 0) {
      L.push('<div style="padding-left:1.3em;text-indent:-1.3em;line-height:1.5em;' + (s.view === 'grouped' || s.view === 'blocs' ? 'margin-top:0.3em;' : '') + '">' + legendBox(normHex(s.vacantColor, '#CCCCCC')) + esc(t('w_vacant')) + ' (' + fmtNum(R.vacant, lang) + ')</div>');
    }
    if (L.length) {
      h.push('<tr><th colspan="2" ' + thHeader + '>' + esc(t('w_political_groups')) + '</th></tr>');
      h.push('<tr><td colspan="2" style="text-align:left;padding:0.2em;line-height:1.5em;">' + L.join('') + '</td></tr>');
    }
    if (s.showMajority && R.total > 0) {
      h.push('<tr><th scope="row" ' + thLabel + '>' + esc(t('w_majority')) + '</th><td ' + td + '>' + fmtNum(R.majority, lang) + '</td></tr>');
    }
    if (s.note) h.push('<tr><td colspan="2" style="text-align:center;font-size:90%;padding:0.4em 0.2em 0.2em;line-height:1.4em;border-top:1px solid ' + C.boxBorder + ';">' + esc(s.note) + '</td></tr>');
    h.push('</tbody></table>');
    return h.join('');
  };

  WB.tableHTML = function (state, R, t, lang) {
    var s = state.settings;
    var bw = Math.max(40, Math.min(400, +s.barWidth || 100));
    var cell = 'border-right:1px solid ' + C.boxBorder + ';border-bottom:1px solid ' + C.boxBorder + ';padding:0.2em 0.4em;line-height:1.5em;';
    var th = 'style="' + cell + 'border-top:1px solid ' + C.boxBorder + ';background-color:' + C.thBg + ';text-align:center;font-weight:bold;"';
    var th1 = 'style="' + cell + 'border-top:1px solid ' + C.boxBorder + ';border-left:1px solid ' + C.boxBorder + ';background-color:' + C.thBg + ';text-align:center;font-weight:bold;"';
    var rows = [];

    function row(u, depth, bold, isSideRow) {
      var color = u.color;
      var label = isSideRow ? esc(t(SIDE_TERM[u.key || u.side])) : nameHTML(u, s, true);
      var abbr = isSideRow ? '' : esc(u.abbr);
      var w = bold ? 'font-weight:bold;' : '';
      var barColor = s.colorBars ? color : C.barFill;
      rows.push('<tr>' +
        '<td style="' + cell + 'border-left:1px solid ' + C.boxBorder + ';background-color:' + color + ';width:4px;padding:0;"></td>' +
        '<td style="' + cell + 'text-align:left;' + w + 'padding-left:' + (0.4 + depth * 1.2).toFixed(1) + 'em;">' + label + '</td>' +
        '<td style="' + cell + 'text-align:center;' + w + '">' + abbr + '</td>' +
        '<td style="' + cell + 'text-align:right;' + w + '">' + fmtNum(u.seats, lang) + '</td>' +
        '<td style="' + cell + 'text-align:right;' + w + '">' + fmtPct(R.total ? u.seats / R.total * 100 : 0, lang) + '</td>' +
        '<td style="' + cell + '">' + compBar(u.seats, R.total, barColor, bw, lang) + '</td>' +
        '</tr>');
    }
    function walk(list, depth) {
      list.forEach(function (a) {
        if (a.seats <= 0 && !a.kids.length) return;
        row(a, depth, a.kids.length > 0);
        if (a.kids.length) walk(a.kids, depth + 1);
      });
    }

    if (s.view === 'grouped') {
      R.sides.forEach(function (sd) { row(sd, 0, true, true); walk(sd.top, 1); });
    } else if (s.view === 'blocs') {
      R.sides.forEach(function (sd) { row(sd, 0, true, true); sd.top.forEach(function (a) { if (a.seats > 0) row(a, 1, false); }); });
    } else if (s.view === 'sides') {
      R.sides.forEach(function (sd) { row(sd, 0, false, true); });
    } else {
      R.units.forEach(function (u) { row(u, 0, false); });
    }
    if (R.vacant > 0) {
      var vc = normHex(s.vacantColor, '#CCCCCC');
      rows.push('<tr><td style="' + cell + 'border-left:1px solid ' + C.boxBorder + ';background-color:' + vc + ';width:4px;padding:0;"></td>' +
        '<td style="' + cell + 'text-align:left;font-style:italic;">' + esc(t('w_vacant')) + '</td><td style="' + cell + '"></td>' +
        '<td style="' + cell + 'text-align:right;">' + fmtNum(R.vacant, lang) + '</td>' +
        '<td style="' + cell + 'text-align:right;">' + fmtPct(R.total ? R.vacant / R.total * 100 : 0, lang) + '</td>' +
        '<td style="' + cell + '">' + compBar(R.vacant, R.total, s.colorBars ? vc : C.barFill, bw, lang) + '</td></tr>');
    }
    rows.push('<tr>' +
      '<th colspan="3" style="' + cell + 'border-left:1px solid ' + C.boxBorder + ';background-color:' + C.thBg + ';text-align:left;">' + esc(t('w_total')) + '</th>' +
      '<th style="' + cell + 'background-color:' + C.thBg + ';text-align:right;">' + fmtNum(R.total, lang) + '</th>' +
      '<th style="' + cell + 'background-color:' + C.thBg + ';text-align:right;">' + fmtPct(R.total ? 100 : 0, lang) + '</th>' +
      '<th style="' + cell + 'background-color:' + C.thBg + ';"></th></tr>');

    return '<table class="wikitable" style="background-color:' + C.boxBg + ';color:' + C.bodyText + ';margin:0;border:none;border-spacing:0;border-collapse:separate;font-family:sans-serif;font-size:100%;">' +
      '<caption style="background-color:#ffffff;font-weight:bold;text-align:center;padding:0.2em 0.4em;line-height:1.5em;color:' + C.bodyText + ';">' + esc(t('w_composition_of').replace('{title}', s.title || t('default_title'))) + '</caption>' +
      '<tbody><tr>' +
      '<th colspan="2" ' + th1 + '>' + esc(t('w_party')) + '</th>' +
      '<th ' + th + '>' + esc(t('w_abbr')) + '</th>' +
      '<th ' + th + '>' + esc(t('w_seats')) + '</th>' +
      '<th ' + th + '>' + esc(t('w_percentage')) + '</th>' +
      '<th ' + th + '>' + esc(t('w_distribution')) + '</th>' +
      '</tr>' + rows.join('') + '</tbody></table>';
  };

  window.WB = WB;
})();
