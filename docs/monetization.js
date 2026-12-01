/* ===== MONETIZATION LAYER =====
 * Ad slot injection (AdSense/Adsterra-ready), affiliate link manager,
 * donation panel, paid paper downloads, and premium tier definitions.
 * Ad network IDs are read from window.SMC_MONETIZATION_CONFIG so no keys live in source.
 */
(function () {
  'use strict';

  var DEFAULTS = {
    adsenseClient: null,        // e.g. 'ca-pub-XXXXXXXX' from SMC_MONETIZATION_CONFIG
    adsterraKey: null,
    affiliate: {
      books: { label: 'Recommended Books', url: 'https://www.amazon.in/s?k=gujarat+government+exam+books' },
      courses: { label: 'Online Courses', url: 'https://www.udemy.com/courses/search/?q=government+exam+preparation' }
    },
    donation: {
      upiId: null,              // from config
      upiName: 'SMC Exam Prep',
      note: 'Support free education content'
    }
  };

  var cfg = Object.assign({}, DEFAULTS, window.SMC_MONETIZATION_CONFIG || {});

  /* ---------- AD SLOTS ---------- */
  function injectAdSlots() {
    // Insert one ad container after the main content of any quiz/exam/study page
    var page = (location.pathname.split('/').pop() || '').toLowerCase();
    var adPages = ['quiz.html','exam.html','mock-test.html','daily-quiz.html','answer-key.html'];
    if (adPages.indexOf(page) === -1) return;

    var container = document.createElement('div');
    container.id = 'smc-ad-slot';
    container.style.cssText = 'max-width:728px;margin:24px auto;padding:12px;text-align:center;border:1px dashed #334155;border-radius:12px;color:#64748b;font-size:12px';
    if (cfg.adsenseClient) {
      try {
        (adsbygoogle = window.adsbygoogle || []).push({}); // eslint-disable-line
      } catch (e) {}
      container.innerHTML = '<ins class="adsbygoogle" style="display:block" data-ad-client="' + esc(cfg.adsenseClient) + '" data-ad-slot="auto" data-ad-format="auto" data-full-width-responsive="true"></ins>';
    } else {
      container.textContent = 'Ad space — configure window.SMC_MONETIZATION_CONFIG.adsenseClient to activate';
    }
    var main = document.querySelector('main') || document.body;
    main.appendChild(container);
  }

  /* ---------- AFFILIATE BLOCK ---------- */
  function renderAffiliateBlock(target) {
    var t = typeof target === 'string' ? document.getElementById(target) : target;
    if (!t) return;
    var items = cfg.affiliate || {};
    var html = '<div style="background:#131a2a;border:1px solid #1e293b;border-radius:12px;padding:16px;margin:20px 0">';
    html += '<h3 style="color:#86efac;margin:0 0 12px;font-size:16px">Recommended Resources</h3>';
    Object.keys(items).forEach(function (k) {
      var a = items[k];
      if (!a || !a.url) return;
      html += '<a href="' + esc(a.url) + '" target="_blank" rel="noopener noreferrer nofollow" style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:#1e293b;border-radius:10px;margin:8px 0;color:#e0e7ff;text-decoration:none;font-size:14px">🔗 ' + esc(a.label) + '</a>';
    });
    html += '<p style="font-size:11px;color:#64748b;margin:8px 0 0">Links may earn us a small commission at no cost to you.</p></div>';
    t.innerHTML = html;
  }

  /* ---------- DONATIONS ---------- */
  function renderDonationPanel(target) {
    var t = typeof target === 'string' ? document.getElementById(target) : target;
    if (!t) return;
    var upi = cfg.donation && cfg.donation.upiId;
    var html = '<div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);border-radius:16px;padding:20px;text-align:center;color:#fff;margin:20px 0">';
    html += '<h3 style="margin:0 0 6px">☕ Support Free Education</h3>';
    html += '<p style="margin:0 0 14px;opacity:.85;font-size:14px">Keep this platform free for every aspirant</p>';
    if (upi) {
      var link = 'upi://pay?pa=' + encodeURIComponent(upi) + '&pn=' + encodeURIComponent(cfg.donation.upiName || 'SMC Exam Prep') + '&tn=' + encodeURIComponent(cfg.donation.note || 'Donation');
      html += '<a href="' + esc(link) + '" style="display:inline-block;background:#fff;color:#4f46e5;font-weight:700;padding:10px 22px;border-radius:10px;text-decoration:none">Donate via UPI</a>';
      // QR via public UPI QR API (no key needed)
      html += '<div style="margin-top:12px"><img alt="UPI QR" src="https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=' + encodeURIComponent(link) + '" style="border-radius:8px;background:#fff;padding:6px"/></div>';
    } else {
      html += '<p style="font-size:13px;opacity:.8">UPI ID not configured. Set window.SMC_MONETIZATION_CONFIG.donation.upiId.</p>';
    }
    html += '</div>';
    t.innerHTML = html;
  }

  /* ---------- PAID DOWNLOADS ---------- */
  var PAPERS = [
    { id: 'papers_2024_cs', title: 'Computer Supervisor 2024 — Full Paper', price: 49, pages: 12 },
    { id: 'papers_2023_cs', title: 'Computer Supervisor  papers 2023', price: 39, pages: 10 },
    { id: 'papers_pack_all', title: 'All Posts Previous Papers Pack (2019-2024)', price: 149, pages: 85 },
    { id: 'notes_cs_core', title: 'Computer Fundamentals Notes Pack', price: 29, pages: 22 },
    { id: 'notes_gk_guj', title: 'Gujarat GK Crash Notes', price: 35, pages: 18 }
  ];

  function renderPaperStore(target) {
    var t = typeof target === 'string' ? document.getElementById(target) : target;
    if (!t) return;
    var html = '<div style="margin:20px 0"><h3 style="color:#86efac">📄 Previous Papers & Notes Store</h3>';
    PAPERS.forEach(function (p) {
      html += '<div style="display:flex;justify-content:space-between;align-items:center;background:#131a2a;border:1px solid #1e293b;border-radius:12px;padding:14px 16px;margin:10px 0">';
      html += '<div><div style="color:#e0e7ff;font-weight:600">' + esc(p.title) + '</div>';
      html += '<div style="color:#64748b;font-size:12px">' + p.pages + ' pages · instant download after payment</div></div>';
      html += '<button data-paper="' + esc(p.id) + '" data-price="' + p.price + '" class="smc-buy-paper" style="background:#4f46e5;color:#fff;border:0;border-radius:10px;padding:9px 16px;font-weight:700;cursor:pointer">₹' + p.price + '</button></div>';
    });
    html += '</div>';
    t.innerHTML = html;
    t.querySelectorAll('.smc-buy-paper').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-paper');
        var price = parseInt(btn.getAttribute('data-price'), 10);
        var user = window.firebase && firebase.apps.length && firebase.auth().currentUser;
        if (!user) { alert('Please login first to purchase downloads.'); return; }
        // Reuse existing payment_requests flow: write a pending request, then redirect to premium page
        firebase.database().ref('payment_requests').push({
          uid: user.uid,
          type: 'paper_purchase',
          paperId: id,
          amount: price,
          status: 'pending',
          createdAt: new Date().toISOString()
        }).then(function (ref) {
          alert('Request created. Complete UPI payment on the Premium page and it will be approved.');
          location.href = 'premium.html?paper=' + encodeURIComponent(id);
        });
      });
    });
  }

  /* ---------- PREMIUM TIERS ---------- */
  var TIERS = [
    { id: 'premium99',  label: 'Premium ₹99',  price: 99,  period: 'lifetime', features: ['mockTests', 'adFree'] },
    { id: 'premium199', label: 'Premium ₹199', price: 199, period: 'lifetime', features: ['mockTests', 'fullAccess', 'adFree', 'paperDownloads'] },
    { id: 'monthly',   label: 'Monthly Pass', price: 49,  period: 'monthly', features: ['mockTests', 'adFree'] },
    { id: 'mockpack',  label: 'Mock Pack (per exam)', price: 29, period: 'one-time', features: ['mockTests'] }
  ];

  function renderTiers(target) {
    var t = typeof target === 'string' ? document.getElementById(target) : target;
    if (!t) return;
    var html = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin:20px 0">';
    TIERS.forEach(function (t2) {
      var isBest = t2.id === 'premium199';
      html += '<div style="background:' + (isBest ? 'linear-gradient(160deg,#312e81,#4f46e5)' : '#131a2a') + ';border:1px solid ' + (isBest ? '#818cf8' : '#1e293b') + ';border-radius:16px;padding:18px;text-align:center">';
      html += '<div style="color:#fff;font-weight:700;font-size:15px">' + esc(t2.label) + '</div>';
      html += '<div style="color:#86efac;font-size:26px;font-weight:800;margin:6px 0">₹' + t2.price + '</div>';
      html += '<div style="color:#94a3b8;font-size:11px">' + esc(t2.period) + '</div></div>';
    });
    html += '</div>';
    return t;
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c];
    });
  }

  window.SMC_MONETIZATION = {
    injectAdSlots: injectAdSlots,
    renderAffiliateBlock: renderAffiliateBlock,
    renderDonationPanel: renderDonationPanel,
    renderPaperStore: renderPaperStore,
    renderTiers: renderTiers,
    TIERS: TIERS
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectAdSlots);
  } else {
    injectAdSlots();
  }
})();
