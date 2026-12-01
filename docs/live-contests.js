/* ===== LIVE QUIZ CONTEST ENGINE =====
 * Time-boxed contests. All participants get the same fixed question set (seeded),
 * scored by correct answers + speed. Results written to Firebase `contests` node.
 * Uses existing Firebase auth; no new backend needed.
 */
(function () {
  'use strict';

  var CONTEST_DURATION = 300; // seconds per contest

  function seededRandom(seed) {
    var s = seed;
    return function () {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  function todaySeed() { return parseInt(new Date().toISOString().slice(0, 10).replace(/-/g, ''), 10); }

  /* Deterministically shuffle + slice a bank so everyone gets the same set */
  function buildContestSet(bank, count) {
    count = count || 15;
    var rng = seededRandom(todaySeed());
    var arr = bank.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr.slice(0, Math.min(count, arr.length));
  }

  /* Scoring: +100 base, -1 per second elapsed, minimum 20 */
  function scoreAnswer(correct, elapsedSeconds) {
    if (!correct) return 0;
    return Math.max(20, 100 - Math.floor(elapsedSeconds));
  }

  function joinContest() {
    return new Promise(function (resolve, reject) {
      if (!window.firebase || !firebase.apps.length) { reject(new Error('Firebase not initialized')); return; }
      var user = firebase.auth().currentUser;
      if (!user) { reject(new Error('Login required')); return; }
      firebase.database().ref('contests/daily/participants/' + user.uid).set({
        uid: user.uid,
        joinedAt: Date.now(),
        score: 0,
        answered: 0
      }).then(resolve).catch(reject);
    });
  }

  /* Submit final score to Firebase for the global contest leaderboard */
  function submitScore(totalScore, answered, correct) {
    return new Promise(function (resolve, reject) {
      if (!window.firebase || !firebase.apps.length) { reject(new Error('Firebase not initialized')); return; }
      var user = firebase.auth().currentUser;
      if (!user) { reject(new Error('Login required')); return; }
      var rec = {
        uid: user.uid,
        name: (user.displayName || 'Player').slice(0, 40),
        score: totalScore,
        answered: answered,
        correct: correct,
        at: new Date().toISOString()
      };
      // Never write email/phone to a public node
      firebase.database().ref('contests/daily/leaderboard_public/' + user.uid).set(rec)
        .then(resolve).catch(reject);
    });
  }

  function watchLeaderboard(cb) {
    if (!window.firebase || !firebase.apps.length) return function () {};
    return firebase.database().ref('contests/daily/leaderboard_public')
      .orderByChild('score').limitToLast(50)
      .on('value', function (snap) {
        var rows = [];
        snap.forEach(function (child) {
          var v = child.val();
          if (v && v.uid && typeof v.score === 'number') rows.push(v);
        });
        rows.sort(function (a, b) { return b.score - a.score; });
        cb(rows);
      });
  }

  window.SMC_CONTESTS = {
    buildContestSet: buildContestSet,
    joinContest: joinContest,
    submitScore: submitScore,
    scoreAnswer: scoreAnswer,
    watchLeaderboard: watchLeaderboard,
    DURATION: CONTEST_DURATION
  };
})();
