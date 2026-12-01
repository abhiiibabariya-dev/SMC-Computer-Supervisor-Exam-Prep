/* ===== REFERRAL REWARDS ENGINE =====
 * Every user gets a share code (uid-based). Referrals grant premium days:
 * inviter +14 days, invited friend +7 days on their first premium purchase.
 * Codes are validated server-side style via Firebase rules (uid match).
 */
(function () {
  'use strict';

  var REWARD_DAYS_INVITER = 14;
  var REWARD_DAYS_FRIEND = 7;

  function codeFor(uid) {
    // Short, typeable code derived from uid
    var h = 0;
    for (var i = 0; i < uid.length; i++) { h = (h * 31 + uid.charCodeAt(i)) >>> 0; }
    return 'SMC' + h.toString(36).toUpperCase().slice(0, 6);
  }

  function myCode() {
    var user = window.firebase && firebase.apps.length && firebase.auth().currentUser;
    return user ? codeFor(user.uid) : null;
  }

  function shareLink() {
    var code = myCode();
    if (!code) return null;
    var base = location.origin + location.pathname.replace(/[^/]*$/, '') + 'index.html';
    return base + '?ref=' + code;
  }

  /* Called on landing page load: if ?ref=CODE present and user logs in later,
   * store pending referral credit for the inviter. */
  function captureReferralParam() {
    try {
      var m = location.search.match(/[?&]ref=([A-Za-z0-9]+)/);
      if (!m) return;
      sessionStorage.setItem('smc_pending_ref', m[1]);
    } catch (e) {}
  }

  /* After login, link the pending referral to this account (once per account) */
  function attachReferral() {
    return new Promise(function (resolve, reject) {
      var user = window.firebase && firebase.apps.length && firebase.auth().currentUser;
      if (!user) { reject(new Error('Login required')); return; }
      var code;
      try { code = sessionStorage.getItem('smc_pending_ref'); } catch (e) {}
      if (!code) { resolve(null); return; }
      firebase.database().ref('referrals/byCode/' + code + '/owner').once('value').then(function (snap) {
        if (!snap.exists()) { resolve(null); return; } // unknown code
        var owner = snap.val();
        if (owner === user.uid) { resolve(null); return; } // self-referral not allowed
        firebase.database().ref('referrals/credited/' + owner + '/' + user.uid).transaction(function (cur) {
          return cur === null ? { friend: user.uid, at: new Date().toISOString(), pending: true } : undefined;
        }).then(resolve).catch(reject);
      }).catch(reject);
    });
  }

  /* Admin/Function side: when invited user pays, credit both parties */
  function creditOnPurchase(inviterUid, friendUid) {
    return new Promise(function (resolve, reject) {
      if (!window.firebase || !firebase.apps.length) { reject(new Error('Firebase not initialized')); return; }
      var updates = {};
      updates['referrals/credits/' + inviterUid + '/' + friendUid] = { days: REWARD_DAYS_INVITER, at: new Date().toISOString() };
      updates['referrals/credits/' + friendUid + '/' + inviterUid] = { days: REWARD_DAYS_FRIEND, at: new Date().toISOString() };
      firebase.database().ref().update(updates).then(resolve).catch(reject);
    });
  }

  function referralCount() {
    return new Promise(function (resolve) {
      var user = window.firebase && firebase.apps.length && firebase.auth().currentUser;
      if (!user) { resolve(0); return; }
      firebase.database().ref('referrals/credits/' + user.uid).once('value', function (snap) {
        resolve(snap.numChildren());
      }, function () { resolve(0); });
    });
  }

  function renderWidget(target) {
    var t = typeof target === 'string' ? document.getElementById(target) : target;
    if (!t) return;
    var code = myCode();
    var link = shareLink();
    var html = '<div style="background:#131a2a;border:1px solid #1e293b;border-radius:14px;padding:18px;margin:20px 0">';
    html += '<h3 style="color:#86efac;margin:0 0 8px">🤝 Refer & Earn</h3>';
    html += '<p style="color:#94a3b8;font-size:13px;margin:0 0 12px">Share your code — friend gets +7 premium days, you get +14 days per successful referral.</p>';
    if (code) {
      html += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">';
      html += '<code style="background:#1e293b;padding:8px 14px;border-radius:8px;color:#86efac;font-size:16px;font-weight:700;letter-spacing:1px">' + code + '</code>';
      if (link) {
        html += '<button id="smc-ref-copy" style="background:#4f46e5;color:#fff;border:0;border-radius:8px;padding:9px 14px;cursor:pointer;font-weight:600">Copy Link</button>';
        html += '<a href="https://wa.me/?text=' + encodeURIComponent('Prepare for SMC exams with me! ' + link) + '" target="_blank" rel="noopener" style="background:#22c55e;color:#fff;border-radius:8px;padding:9px 14px;text-decoration:none;font-weight:600">Share on WhatsApp</a>';
      }
      html += '</div>';
    } else {
      html += '<p style="color:#fca5a5;font-size:13px">Login to get your referral code.</p>';
    }
    html += '</div>';
    t.innerHTML = html;
    var btn = document.getElementById('smc-ref-copy');
    if (btn && link) {
      btn.addEventListener('click', function () {
        try {
          navigator.clipboard.writeText(link).then(function () { btn.textContent = 'Copied!'; });
        } catch (e) {
          prompt('Copy your referral link:', link);
        }
      });
    }
  }

  window.SMC_REFERRALS = {
    myCode: myCode,
    shareLink: shareLink,
    captureReferralParam: captureReferralParam,
    attachReferral: attachReferral,
    creditOnPurchase: creditOnPurchase,
    referralCount: referralCount,
    renderWidget: renderWidget
  };

  captureReferralParam();
})();
