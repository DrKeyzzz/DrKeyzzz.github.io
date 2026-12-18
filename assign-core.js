/* MTGAssign (2026-12-01): a student's assignments, for My Report's Assignments tab.
   The same rules as the teacher's All games dashboard (hub/teacher/all: gradeList, aKey, aOut, ptsOf) and the home page's
   "From your teacher" card (hub/index.html: assignDone, taskLink, mapWhat), copied here so My Report needs neither page.
   Keep them in step: a change to how assignments are counted must be made in all three (and shared/mtg-assign.snippet.html).
   Official grades: after an assignment ends, the teacher's dashboard writes classes/<code>/grade_notes/<gid>_<sid> when it shows
   that assignment's table (gid = 'g' + fnv(aKey(a))). Until then the grade here is counted from this device's practice history. */
(function () {
  var OPEN_END = '9999-12-31';
  var GAMES = [
    { id: 'rooftop', name: 'Rooftop Runner', acc: '#ff4fa3', url: 'https://drkeyzzz.github.io/rooftop-runner/' },
    { id: 'tidal', name: 'Tidal Tones', acc: '#ffc85c', url: 'https://drkeyzzz.github.io/tidal-tones/' },
    { id: 'rhythm', name: 'The Big Score', acc: '#f5c542', url: 'https://drkeyzzz.github.io/rhythm-trainer/' },
    { id: 'scale', name: 'Scale Quest', acc: '#3ee8f0', url: 'https://drkeyzzz.github.io/scale-quest/' },
    { id: 'earshot', name: 'Earshot Saloon', acc: '#ff9a4a', url: 'https://drkeyzzz.github.io/earshot-saloon/' },
    { id: 'brainwaves', name: 'Brainwaves', acc: '#7c8cff', url: 'https://drkeyzzz.github.io/brainwaves/' },
  ];
  var GAME = {}; GAMES.forEach(function (g) { GAME[g.id] = g; });
  GAME.listen = { id: 'listen', name: 'Critical Listening Lab', acc: '#ff5fd2', url: 'https://drkeyzzz.github.io/critical-listening-lab/' };
  var BW_AREAS = { synapse: 'Sharp or Flat?', intervals: 'Intervals', chords: 'Chord Colors', progressions: 'Progressions', scales: 'Scales and modes', voice: 'Pick a Voice', tuner: 'Tuner', pitch: 'Perfect Pitch' };
  var FOCUS = {
    scale: function (l) { return /(major|minor|Dorian|Phrygian|Lydian|Mixolydian|Aeolian|Locrian)$/.test(l) || /^(Tonic|Supertonic|Mediant|Subdominant|Dominant|Submediant|Leading Tone)$/.test(l); },
    rhythm: function (l) { return /^(Quarters & eighths|Sixteenths|Dotted rhythms|Rests|Syncopation|Compound beat|Triplets|Hemiola & duplets)$/.test(l) || / (level|time)$/.test(l); },
    tidal: function (l) { return /^(Treble|Bass|Alto) clef notes$|^Ledger lines$|^Intervals$|^Chords$|^Triads$|^Seventh chords$| in [A-G][♯♭]?$|^[A-G][♯♭]?\d|^([MmPAd][2-8]|2nd|3rd|[4-7]th|Octave)$/.test(l); },
    earshot: function (l) { return /^(Minor|Major|Perfect|Augmented|Diminished) (unison|2nd|3rd|4th|5th|6th|7th|octave)$|^Tritone$|^Octave$/.test(l); },
    brainwaves: function (l) { var a = l.split(' · ')[0]; return Object.keys(BW_AREAS).some(function (k) { return BW_AREAS[k] === a; }); },
    rooftop: function (l) { return /^(Sixteenth triplets|Syncopation|Eighth notes|Quarter notes|Dotted quarters|Half notes|Dotted halves|Whole notes|Sixteenth notes|Dotted eighths|Triplets)$/.test(l); },
  };
  var MAP_NAMES = ['Sharp Keys', 'Flat Keys', 'Natural Minor', 'Key Signatures', 'Modes', 'Harmonic Minor', 'Melodic Minor'], MAP_LEN = [8, 7, 15, 9, 8, 15, 15], MAP_NUM = [1, 2, 3, 6, 7, 4, 5];   // by stored world; MAP_NUM = the number shown (Scale Quest MAP_ORDER, 2026-12-01)
  // short names for a scale list (2026-12-10; same as the dashboard's keysLabel)
  var KEYNAME = { nat: 'natural minor', harm: 'harmonic minor', mel: 'melodic minor', dor: 'Dorian', phr: 'Phrygian', lyd: 'Lydian', mix: 'Mixolydian', aeo: 'Aeolian', loc: 'Locrian' };
  function keysLabel(keys) {
    var typ = function (k) { return String(k).split(':')[1] || ''; }, nice = function (k) { var p = String(k).split(':'), r = p[0], t = p[1]; return !t ? r : t === 'nat' ? r + 'm' : t === 'harm' ? r + 'm harm.' : t === 'mel' ? r + 'm mel.' : r + ' ' + (KEYNAME[t] || t); };
    if (keys.length <= 4) return keys.map(nice).join(', ');
    var by = {}; keys.forEach(function (k) { by[typ(k)] = (by[typ(k)] || 0) + 1; });
    return Object.keys(by).map(function (t) { var n = by[t], nm = t ? KEYNAME[t] || t : 'major'; return n >= 15 ? 'All ' + nm : n + ' ' + nm + (n === 1 ? ' scale' : ' scales'); }).join(' + ');
  }
  function skl(t) { return t.skills && t.skills.length ? t.skills : t.skill ? [t.skill] : []; }
  // the dashboard's aKey / stab: the same text whatever order Firestore returns map keys in
  function stab(v) { return Array.isArray(v) ? '[' + v.map(stab) + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(function (k) { return k + ':' + stab(v[k]); }) + '}' : JSON.stringify(v); }
  function aKey(a) { return a.id || [a.start, a.end, stab(a.tasks)].join('|'); }
  function fnv(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }
  function gid(a) { return 'g' + fnv(aKey(a)); }
  function aOutKey(a) { return a.id || a.start + '_' + a.end; }
  function out(c, a) { var v = Number(c && a && c.grade_out_of && c.grade_out_of[aOutKey(a)]); return v > 0 ? v : 10; }
  function pts(pct, o) { return Math.floor(Math.min(100, pct) * o / 100); }   // rounded down: full points only when done
  // every assignment of a class, newest first (the dashboard's gradeList)
  function list(c) {
    var all = [].concat((c && c.hub_assignment) || [], (c && Array.isArray(c.hub_assignments) && c.hub_assignments) || []), seen = {};
    return all.filter(function (a) { if (!a || !Array.isArray(a.tasks) || !a.tasks.length || !a.start || !a.end || seen[aKey(a)]) return false; seen[aKey(a)] = 1; return true; })
      .sort(function (x, y) { return y.start.localeCompare(x.start) || y.end.localeCompare(x.end); });
  }
  // this device's practice history, Brainwaves areas folded into one game (the home page's history + foldBrainwaves)
  function history(sid) {
    var h = null; try { h = JSON.parse(localStorage.getItem('mtg_hist_v1:' + sid) || 'null'); } catch (e) {}
    var days = h && h.days ? h.days : {};
    Object.keys(days).forEach(function (d) { var day = days[d]; Object.keys(BW_AREAS).forEach(function (id) {
      var x = day[id]; if (!x) return; delete day[id];
      var b = day.brainwaves || (day.brainwaves = { answers: 0, correct: 0, ms: 0, skills: {}, areas: {} });
      b.areas[BW_AREAS[id]] = [x.correct || 0, x.answers || 0]; (b.areaMs || (b.areaMs = {}))[BW_AREAS[id]] = x.ms || 0; b.answers += x.answers || 0; b.correct += x.correct || 0; b.ms += x.ms || 0;
      Object.keys(x.skills || {}).forEach(function (lab) { var k = BW_AREAS[id] + ' · ' + lab, s = b.skills[k] || (b.skills[k] = [0, 0]); s[0] += x.skills[lab][0]; s[1] += x.skills[lab][1]; });
    }); });
    return days;
  }
  // a Brainwaves minutes task with area skills counts only those areas' time (2026-12-03); null = every area
  function bwMin(t, g) {
    if (t.game !== 'brainwaves' || !g.areaMs) return null;
    var names = Object.keys(BW_AREAS).map(function (k) { return BW_AREAS[k]; }), A = skl(t).map(function (k) { return k.split(' · ')[0]; }).filter(function (k, i, l) { return names.indexOf(k) >= 0 && l.indexOf(k) === i; });
    return A.length ? A.reduce(function (m, k) { return m + (g.areaMs[k] || 0); }, 0) : null;
  }
  // the home page's assignDone
  function done(days, a, t, j) {   // j = 0: right answers instead (2026-12-18)
    if (j == null) j = 1;
    if (t.unit === 'levels') {
      var M = t.settings || {}, w = (+M.map || 0) - 1, lo = (+M.mapFrom || 1) - 1, hi = +M.mapTo ? +M.mapTo - 1 : 99, seen = {};
      Object.keys(days).forEach(function (d) { if (d < a.start || d > a.end) return; var lv = (days[d].scale || {}).lv || {};
        Object.keys(lv).forEach(function (k) { var q = k.split(':'); if (+q[0] === w && +q[1] >= lo && +q[1] <= hi && lv[k] >= 1) seen[k] = 1; }); });
      return Object.keys(seen).length;
    }
    var gids = t.game === 'any' ? GAMES.map(function (g) { return g.id; }).concat('listen') : [t.game], n = 0;
    Object.keys(days).forEach(function (d) {
      if (d < a.start || d > a.end) return;
      gids.forEach(function (id) { var g = days[d][id]; if (!g) return;
        n += t.unit === 'minutes' ? (!j ? 0 : bwMin(t, g) != null ? bwMin(t, g) : (g.ms || 0)) : skl(t).length ? skl(t).reduce(function (m, k) { return m + (((g.skills || {})[k] || (g.areas || {})[k] || [0, 0])[j]); }, 0) : ((j ? g.answers : g.correct) || 0); });
    });
    return t.unit === 'minutes' ? Math.floor(n / 60000) : n;
  }
  // grade = how much of each task is done (each capped at 100%), averaged (the dashboard's loadGrades)
  function grade(counts, a) { return Math.round(100 * a.tasks.reduce(function (s, t, i) { return s + Math.min(1, (counts[i] || 0) / Math.max(1, t.goal)); }, 0) / a.tasks.length); }
  function b64url(o) { var bin = ''; new TextEncoder().encode(JSON.stringify(o)).forEach(function (b) { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function link(t) {
    var g = GAME[t.game]; if (!g) return '';
    var one = !(t.skills && t.skills.length > 1) && t.skill, focus = one && FOCUS[g.id] && FOCUS[g.id](t.skill);
    if (!t.settings) return focus ? g.url + '?focus=' + encodeURIComponent(t.skill) : g.url;
    return g.url + '?settings=' + b64url(t.settings) + (focus ? '&focus=' + encodeURIComponent(t.skill) : '');
  }
  function title(t) {
    var g = GAME[t.game], M = t.unit === 'levels' && t.settings, w = M ? +M.map - 1 : -1;
    var what = w >= 0 && w < MAP_NAMES.length ? 'Map World ' + MAP_NUM[w] + ' ' + MAP_NAMES[w] + ', levels ' + (+M.mapFrom || 1) + ' to ' + (+M.mapTo || MAP_LEN[w])
      : skl(t).join(', ') || (t.settings && t.settings.ksLevel >= 1 ? 'Key signatures, level ' + t.settings.ksLevel
      : t.settings && Array.isArray(t.settings.keys) && t.settings.keys.length ? keysLabel(t.settings.keys) : 'any practice');
    return (g ? g.name : 'Any game') + ': ' + what;
  }
  function unit(t) { return t.unit === 'minutes' ? 'min' : t.unit === 'levels' ? 'levels' : 'answers'; }
  // starting point (2026-12-10): same rule as the home page's asgBase (counts from when this computer first saw an assignment made today)
  function base(sid, a, i, t, now, right) {   // right: kept as '<key>:r' for the game's first-N snapshot (2026-12-18)
    var d = new Date(), td = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (!a || !(+a.set_ms) || a.start !== td || t.unit === 'levels' || Date.now() < +a.set_ms) return 0;
    var K = 'mtg_asgbase_v1:' + sid, m = {}; try { m = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) {}
    var k = (a.id || a.start + '_' + a.end) + ':' + i;
    if (!(k in m)) { m[k] = now; if (right != null) m[k + ':r'] = right; try { localStorage.setItem(K, JSON.stringify(m)); } catch (e) {} }
    return +m[k] || 0;
  }
  window.MTGAssign = { base: base, fnv: fnv, OPEN_END: OPEN_END, GAME: GAME, list: list, aKey: aKey, gid: gid, out: out, pts: pts, history: history, done: done, grade: grade, link: link, title: title, unit: unit };
})();
