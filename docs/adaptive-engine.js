/* ===== ADAPTIVE AI TEST ENGINE =====
 * Tracks per-topic accuracy per user (localStorage + optional Firebase sync),
 * picks questions weighted toward weak topics, and adapts difficulty.
 * Pure client-side; no API cost. Integrates with existing mcq-bank.js questions.
 */
(function () {
  'use strict';
  var STORE_KEY = 'smc_adaptive_profile_v1';
  var MAX_HISTORY = 50;

  function load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || { topics: {}, history: [] }; }
    catch (e) { return { topics: {}, history: [] }; }
  }
  function save(p) { try { localStorage.setItem(STORE_KEY, JSON.stringify(p)); } catch (e) {} }

  function recordAnswer(topic, correct, difficulty) {
    var p = load();
    var t = p.topics[topic] || { seen: 0, right: 0, lastSeen: 0, avgDifficulty: 0 };
    t.seen++; if (correct) t.right++;
    t.lastSeen = Date.now();
    t.avgDifficulty = t.avgDifficulty ? (t.avgDifficulty * 0.8 + (difficulty || 1) * 0.2) : (difficulty || 1);
    p.topics[topic] = t;
    p.history.unshift({ topic: topic, correct: !!correct, at: Date.now() });
    if (p.history.length > MAX_HISTORY) p.history.length = MAX_HISTORY;
    save(p);
  }

  function topicWeakness(topic) {
    var p = load();
    var t = p.topics[topic];
    if (!t || t.seen < 3) return 0.5;             // not enough data: neutral
    return 1 - (t.right / t.seen);                  // 0 = strong, 1 = weak
  }

  function weakestTopics(n) {
    var p = load();
    return Object.keys(p.topics)
      .filter(function (k) { return p.topics[k].seen >= 3; })
      .map(function (k) { return { topic: k, weakness: 1 - p.topics[k].right / p.topics[k].seen }; })
      .sort(function (a, b) { return b.weakness - a.weakness; })
      .slice(0, n || 5);
  }

  /* Build an adaptive paper from a question bank.
   * bank: [{ q, options, answer, topic, difficulty }] (mcq-bank compatible)
   * count: number of questions to select */
  function buildPaper(bank, count) {
    count = count || 20;
    var scored = bank.map(function (q) {
      var w = topicWeakness(q.topic || 'general');
      // prefer weak topics, then mid difficulty (zone of proximal development)
      var diff = q.difficulty || 1;
      var zpd = 1 - Math.abs(diff - (w > 0.5 ? 1 : 2)); // weak users get easier, strong get harder
      var recencyPenalty = 0;
      var p = load();
      for (var i = 0; i < p.history.length && i < 10; i++) {
        if (p.history[i].topic === (q.topic || 'general')) recencyPenalty += 0.1; // avoid repeats
      }
      return { q: q, score: w * 2 + zpd - recencyPenalty + Math.random() * 0.5 };
    });
    scored.sort(function (a, b) { return b.score - a.score; });
    return scored.slice(0, count).map(function (s) { return s.q; });
  }

  /* Smart revision: topics not practiced in 3+ days with weakness > 0.4 */
  function revisionSuggestions() {
    var p = load(), out = [], now = Date.now();
    Object.keys(p.topics).forEach(function (k) {
      var t = p.topics[k];
      var daysIdle = (now - t.lastSeen) / 86400000;
      var weakness = 1 - t.right / t.seen;
      if (t.seen >= 3 && (daysIdle >= 3 || weakness > 0.4)) {
        out.push({ topic: k, weakness: Math.round(weakness * 100), daysIdle: Math.round(daysIdle) });
      }
    });
    return out.sort(function (a, b) { return b.weakness - a.weakness; }).slice(0, 6);
  }

  window.SMC_ADAPTIVE = {
    recordAnswer: recordAnswer,
    buildPaper: buildPaper,
    weakestTopics: weakestTopics,
    revisionSuggestions: revisionSuggestions,
    profile: load
  };
})();
