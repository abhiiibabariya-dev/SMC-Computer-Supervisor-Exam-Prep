/* ===== GAMIFICATION ENGINE =====
 * XP, levels, streaks, badges — stored in localStorage + Firebase sync.
 * Fully offline-capable. Firebase sync happens when user is authenticated.
 */
(function () {
  'use strict';
  var G_KEY = 'smc_gamification_v1';

  var LEVELS = [
    { level: 1, label: 'Aspirant',     minXP: 0,    badge: '🌱' },
    { level: 2, label: 'Learner',      minXP: 100,  badge: '📚' },
    { level: 3, label: 'Practitioner', minXP: 300,  badge: '✏️'  },
    { level: 4, label: 'Contender',    minXP: 700,  badge: '⚡'  },
    { level: 5, label: 'Scholar',      minXP: 1500, badge: '🎯'  },
    { level: 6, label: 'Expert',       minXP: 3000, badge: '🏆'  },
    { level: 7, label: 'Champion',     minXP: 6000, badge: '👑'  },
    { level: 8, label: 'Topper',       minXP: 10000, badge: '🌟' }
  ];

  var BADGE_DEFS = {
    first_quiz:     { label: 'First Quiz',      icon: '🎉', desc: 'Completed your first quiz' },
    streak_3:       { label: 'Hot Streak',       icon: '🔥', desc: '3-day login streak' },
    streak_7:       { label: 'Week Warrior',     icon: '⚔️',  desc: '7-day login streak' },
    streak_30:      { label: 'Iron Will',        icon: '🛡️', desc: '30-day login streak' },
    perfect_quiz:   { label: 'Perfect Score',    icon: '💎', desc: 'Got 100% on a quiz' },
    top_10:         { label: 'Top 10',           icon: '🏅', desc: 'Ranked in top 10 on leaderboard' },
    paid_supporter: { label: 'Supporter',        icon: '💎', desc: 'Premium member' },
    referral_1:     { label: 'Recruiter',        icon: '🤝', desc: 'Referred 1 friend' },
    referral_5:     { label: 'Ambassador',       icon: '🌐', desc: 'Referred 5 friends' },
    daily_10:       { label: 'Daily Grinder',    icon: '📅', desc: 'Played daily quiz 10 days' },
    mock_complete:  { label: 'Mock Master',      icon: '📝', desc: 'Completed a full mock test' }
  };

  function load() {
    try { return JSON.parse(localStorage.getItem(G_KEY)) || {
      xp: 0, level: 1, streakDays: 0, lastLogin: null,
      badges: [], totalQuizzes: 0, totalCorrect: 0, totalQuestions: 0
    }; } catch (e) { return { xp:0,level:1,streakDays:0,lastLogin:null,badges:[],totalQuizzes:0,totalCorrect:0,totalQuestions:0 }; }
  }
  function save(g) { try { localStorage.setItem(G_KEY, JSON.stringify(g)); } catch (e) {} }

  function levelFor(xp) {
    var lv = LEVELS[0];
    for (var i = 0; i < LEVELS.length; i++) { if (xp >= LEVELS[i].minXP) lv = LEVELS[i]; }
    return lv;
  }

  function awardBadge(g, key) {
    if (!g.badges.includes(key) && BADGE_DEFS[key]) {
      g.badges.push(key);
      _notify(BADGE_DEFS[key].icon + ' Badge Unlocked: ' + BADGE_DEFS[key].label);
    }
  }

  function _notify(msg) {
    var el = document.getElementById('smc-gamification-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'smc-gamification-toast';
      el.style.cssText = 'position:fixed;bottom:80px;right:20px;z-index:9999;background:#1e293b;border:1px solid #4f46e5;color:#e0e7ff;padding:12px 18px;border-radius:12px;font-size:14px;font-weight:600;box-shadow:0 8px 32px rgba(0,0,0,.5);transition:opacity .4s;opacity:0;pointer-events:none;max-width:260px';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.style.opacity = '0'; }, 3000);
  }

  /* Call after every quiz/exam attempt */
  function recordQuiz(opts) {
    // opts: { correct, total, perfect, examType }
    var g = load();
    var xpEarned = Math.floor((opts.correct / Math.max(opts.total, 1)) * 20) + 5;
    if (opts.perfect) { xpEarned += 25; awardBadge(g, 'perfect_quiz'); }
    g.xp += xpEarned;
    g.totalQuizzes = (g.totalQuizzes || 0) + 1;
    g.totalCorrect = (g.totalCorrect || 0) + opts.correct;
    g.totalQuestions = (g.totalQuestions || 0) + opts.total;
    var newLevel = levelFor(g.xp);
    if (newLevel.level > g.level) {
      g.level = newLevel.level;
      _notify('🎊 Level Up! You are now ' + newLevel.label + ' ' + newLevel.badge);
    }
    if (g.totalQuizzes === 1) awardBadge(g, 'first_quiz');
    if (g.totalQuizzes >= 10) awardBadge(g, 'daily_10');
    if (opts.examType === 'mock') awardBadge(g, 'mock_complete');
    _notify('+' + xpEarned + ' XP');
    save(g);
    syncToFirebase(g);
    return { xpEarned: xpEarned, level: levelFor(g.xp), g: g };
  }

  /* Call on each page load when user is logged in */
  function recordDailyLogin() {
    var g = load();
    var today = new Date().toDateString();
    if (g.lastLogin === today) return g;
    var yesterday = new Date(Date.now() - 86400000).toDateString();
    if (g.lastLogin === yesterday) {
      g.streakDays = (g.streakDays || 0) + 1;
    } else if (g.lastLogin !== today) {
      g.streakDays = 1;
    }
    g.lastLogin = today;
    g.xp = (g.xp || 0) + 10; // daily login XP
    _notify('🌅 Daily login +10 XP | Streak: ' + g.streakDays + ' days 🔥');
    if (g.streakDays >= 3)  awardBadge(g, 'streak_3');
    if (g.streakDays >= 7)  awardBadge(g, 'streak_7');
    if (g.streakDays >= 30) awardBadge(g, 'streak_30');
    save(g);
    syncToFirebase(g);
    return g;
  }

  function awardPremiumBadge() {
    var g = load(); awardBadge(g, 'paid_supporter'); save(g); syncToFirebase(g);
  }

  function awardReferralBadge(count) {
    var g = load();
    if (count >= 1) awardBadge(g, 'referral_1');
    if (count >= 5) awardBadge(g, 'referral_5');
    save(g); syncToFirebase(g);
  }

  function syncToFirebase(g) {
    try {
      if (!window.firebase || !firebase.apps.length) return;
      var user = firebase.auth().currentUser;
      if (!user) return;
      firebase.database().ref('gamification/' + user.uid).set({
        xp: g.xp, level: g.level, streakDays: g.streakDays,
        badges: g.badges, totalQuizzes: g.totalQuizzes,
        updatedAt: Date.now()
      });
    } catch (e) {}
  }

  function getProfile() {
    var g = load();
    var lv = levelFor(g.xp);
    var next = LEVELS.find(function (l) { return l.level === lv.level + 1; });
    return {
      xp: g.xp, level: lv, streakDays: g.streakDays || 0,
      badges: (g.badges || []).map(function (k) { return Object.assign({ key: k }, BADGE_DEFS[k] || { label: k, icon: '🏅' }); }),
      nextLevel: next || null,
      xpToNext: next ? next.minXP - g.xp : 0,
      totalQuizzes: g.totalQuizzes || 0,
      accuracy: g.totalQuestions > 0 ? Math.round((g.totalCorrect / g.totalQuestions) * 100) : 0
    };
  }

  window.SMC_GAMIFICATION = {
    recordQuiz: recordQuiz,
    recordDailyLogin: recordDailyLogin,
    awardPremiumBadge: awardPremiumBadge,
    awardReferralBadge: awardReferralBadge,
    getProfile: getProfile,
    LEVELS: LEVELS,
    BADGE_DEFS: BADGE_DEFS,
    levelFor: levelFor
  };
})();
