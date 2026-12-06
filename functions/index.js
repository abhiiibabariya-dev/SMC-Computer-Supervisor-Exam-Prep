const functions = require('firebase-functions');
const admin = require('firebase-admin');
const nodemailer = require('nodemailer');

admin.initializeApp();
const db = admin.database();
const auth = admin.auth();

// Email configuration (set via Firebase Functions config or environment variables)
const EMAIL_HOST = functions.config().email?.host || process.env.EMAIL_HOST || 'smtp.gmail.com';
const EMAIL_PORT = parseInt(functions.config().email?.port || process.env.EMAIL_PORT || '465', 10);
const EMAIL_SECURE = (functions.config().email?.secure || process.env.EMAIL_SECURE || 'true') === 'true';
const EMAIL_USER = functions.config().email?.user || process.env.EMAIL_USER;
const EMAIL_PASS = functions.config().email?.pass || process.env.EMAIL_PASS;
const ADMIN_EMAIL = functions.config().email?.admin || process.env.ADMIN_EMAIL || 'abhibabariya@gmail.com';

// Create nodemailer transporter for sending emails
function createTransporter() {
  return nodemailer.createTransport({
    host: EMAIL_HOST,
    port: EMAIL_PORT,
    secure: EMAIL_SECURE,
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS
    }
  });
}

// HTML-escape user-controlled values before interpolating into email HTML
function escHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// Send login notification email to admin
async function sendLoginNotification(user, deviceInfo, ip) {
  if (!EMAIL_USER || !EMAIL_PASS) {
    console.warn('Email credentials not configured, skipping login notification');
    return;
  }

  try {
    const transporter = createTransporter();

    // Get user profile for additional details
    const userSnap = await db.ref(`users/${user.uid}`).once('value');
    const profile = userSnap.val() || {};

    const now = new Date();
    const istTime = now.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    const mailOptions = {
      from: `"SMC Exam Prep Security" <${EMAIL_USER}>`,
      to: ADMIN_EMAIL,
      subject: `🔐 New Login Alert: ${user.email || user.uid}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #0b0f1a; color: #cbd5e1; border-radius: 12px; border: 1px solid #1e293b;">
          <div style="background: #4f46e5; padding: 20px; border-radius: 8px 8px 0 0; text-align: center;">
            <h1 style="margin: 0; color: #fff; font-size: 24px;">🔐 SMC Exam Prep - Login Alert</h1>
          </div>
          <div style="padding: 24px; background: #131a2a; border-radius: 0 0 8px 8px; border: 1px solid #1e293b; border-top: none;">
            <p style="font-size: 16px; color: #e0e7ff;">A user has just logged into the SMC Exam Prep platform.</p>

            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <tr>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; font-weight: bold; color: #86efac; width: 30%;">Email</td>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; color: #fff;">${escHtml(user.email || 'Not provided')}</td>
              </tr>
              <tr>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; font-weight: bold; color: #86efac;">User ID</td>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; color: #fff; font-family: monospace; font-size: 12px;">${escHtml(user.uid)}</td>
              </tr>
              <tr>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; font-weight: bold; color: #86efac;">Name</td>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; color: #fff;">${escHtml(profile.name || user.displayName || 'Not set')}</td>
              </tr>
              <tr>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; font-weight: bold; color: #86efac;">Mobile</td>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; color: #fff;">${escHtml(profile.mobile || 'Not provided')}</td>
              </tr>
              <tr>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; font-weight: bold; color: #86efac;">Plan</td>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; color: #fff;">${escHtml(profile.planLabel || profile.plan || 'Free')}</td>
              </tr>
              <tr>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; font-weight: bold; color: #86efac;">Device</td>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; color: #fff; font-size: 12px;">${escHtml(deviceInfo || 'Unknown')}</td>
              </tr>
              <tr>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; font-weight: bold; color: #86efac;">IP Address</td>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; color: #fff; font-family: monospace;">${escHtml(ip || 'Unknown')}</td>
              </tr>
              <tr>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; font-weight: bold; color: #86efac;">Time (IST)</td>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; color: #fff;">${istTime}</td>
              </tr>
              <tr>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; font-weight: bold; color: #86efac;">Email Verified</td>
                <td style="padding: 12px; background: #1e293b; border: 1px solid #334155; color: #fff;">${user.emailVerified ? '✅ Yes' : '❌ No'}</td>
              </tr>
            </table>

            <div style="margin-top: 24px; padding: 16px; background: #1e293b; border-radius: 8px; border: 1px solid #334155; font-size: 12px; color: #64748b;">
              <strong>Security Note:</strong> If this login was not authorized, you can revoke all sessions for this user from the Admin Control Panel.
            </div>

            <p style="margin-top: 24px; font-size: 12px; color: #64748b; text-align: center;">
              This is an automated security notification from SMC Exam Prep.
            </p>
          </div>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`Login notification email sent to ${ADMIN_EMAIL} for user ${user.uid}`);
  } catch (error) {
    console.error('Failed to send login notification email:', error);
  }
}

// Cloud Function: Verify payment and update user subscription
exports.createPaymentRequest = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  const { orderId, txnId, name, phone, email, plan, amount } = data || {};
  const prices = { premium99: 99, premium199: 199 };
  if (!orderId || !/^[A-Z0-9-]{8,80}$/.test(String(orderId))) throw new functions.https.HttpsError('invalid-argument', 'Invalid order ID');
  if (!prices[plan] || Number(amount) !== prices[plan]) throw new functions.https.HttpsError('invalid-argument', 'Invalid plan or amount');
  const normalizedTxnId = String(txnId || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9-]{6,80}$/.test(normalizedTxnId)) throw new functions.https.HttpsError('invalid-argument', 'Invalid UPI transaction ID');
  if (!String(name || '').trim() || !/^\d{10}$/.test(String(phone || ''))) throw new functions.https.HttpsError('invalid-argument', 'Valid name and phone are required');
  const orderRef = db.ref(`payment_requests/${orderId}`);
  const existing = await orderRef.once('value');
  if (existing.exists()) throw new functions.https.HttpsError('already-exists', 'Order already exists');
  const duplicate = await db.ref('payment_requests').orderByChild('normalizedTxnId').equalTo(normalizedTxnId).once('value');
  if (duplicate.exists()) throw new functions.https.HttpsError('already-exists', 'This UPI transaction ID was already submitted');
  const now = new Date().toISOString();
  await orderRef.set({ orderId: String(orderId), uid: context.auth.uid, email: context.auth.token.email || String(email || '').trim(), name: String(name).trim().slice(0, 120), phone: String(phone), plan, planLabel: plan === 'premium199' ? 'Premium ₹199' : 'Premium ₹99', amount: prices[plan], txnId: String(txnId).trim(), normalizedTxnId, status: 'pending', createdAt: now, source: 'website' });
  await db.ref('audit').push({ uid: context.auth.uid, ev: 'payment_submitted', t: now, d: { orderId: String(orderId), plan, amount: prices[plan], txnId: normalizedTxnId, status: 'pending' } });
  return { success: true, orderId: String(orderId), status: 'pending' };
});

exports.verifyPayment = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  const orderId = String(data?.orderId || '');
  const paymentSnap = await db.ref(`payment_requests/${orderId}`).once('value');
  const payment = paymentSnap.val();
  if (!payment) throw new functions.https.HttpsError('not-found', 'Payment request not found');
  if (payment.uid !== context.auth.uid) throw new functions.https.HttpsError('permission-denied', 'Payment request does not belong to user');
  if (payment.status === 'approved') return { success: true, status: 'approved', plan: payment.approvedPlan || payment.plan };
  if (!['pending', 'rejected', 'failed'].includes(payment.status)) throw new functions.https.HttpsError('failed-precondition', 'Payment cannot be resubmitted in its current state');
  return { success: true, status: payment.status, message: 'Payment remains pending administrator verification' };
});

exports.createProduct = functions.https.onCall(async (data, context) => {
  if (!context.auth || context.auth.token.admin !== true) throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  const { productId, name, description, price, category, contentRef, published } = data || {};
  if (!/^[a-z0-9_-]{3,80}$/.test(String(productId || '')) || !String(name || '').trim() || !Number.isInteger(Number(price)) || Number(price) < 0) throw new functions.https.HttpsError('invalid-argument', 'Invalid product');
  const now = new Date().toISOString();
  await db.ref(`products/${productId}`).set({ productId, name: String(name).trim().slice(0, 160), description: String(description || '').slice(0, 2000), price: Number(price), category: String(category || 'digital').slice(0, 80), contentRef: String(contentRef || '').slice(0, 200), published: published === true, createdAt: now, updatedAt: now });
  await db.ref('audit').push({ uid: context.auth.uid, ev: 'product_updated', t: now, d: { productId, price: Number(price), published: published === true } });
  return { success: true, productId };
});

exports.createProductPurchase = functions.https.onCall(async (data, context) => {
  if (!context.auth) throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  const productId = String(data?.productId || '');
  const productSnap = await db.ref(`products/${productId}`).once('value');
  const product = productSnap.val();
  if (!product || product.published !== true) throw new functions.https.HttpsError('not-found', 'Product unavailable');
  const purchaseId = `PUR-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,8).toUpperCase()}`;
  const now = new Date().toISOString();
  await db.ref(`purchases/${purchaseId}`).set({ purchaseId, uid: context.auth.uid, productId, amount: Number(product.price), status: 'pending', createdAt: now });
  await db.ref('audit').push({ uid: context.auth.uid, ev: 'product_purchase_created', t: now, d: { purchaseId, productId, amount: Number(product.price), status: 'pending' } });
  return { success: true, purchaseId, status: 'pending', amount: Number(product.price) };
});

// Cloud Function: Get user's subscription status (for client-side checks)
exports.getSubscriptionStatus = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const uid = context.auth.uid;

  try {
    const userSnap = await db.ref(`users/${uid}`).once('value');
    const userData = userSnap.val();

    if (!userData) {
      throw new functions.https.HttpsError('not-found', 'User profile not found');
    }

    return {
      plan: userData.plan || 'free',
      planLabel: userData.planLabel || 'Free',
      subscriptionStatus: userData.subscriptionStatus || 'none',
      entitlements: userData.entitlements || { mockTests: false, fullAccess: false },
      expiresAt: userData.expiresAt || null
    };
  } catch (error) {
    console.error('Get subscription error:', error);
    throw new functions.https.HttpsError('internal', 'Failed to get subscription status');
  }
});

// Cloud Function: Admin - bulk approve payments (for admin console)
exports.adminApprovePayment = functions.https.onCall(async (data, context) => {
  if (!context.auth || context.auth.token.admin !== true) throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  const orderId = String(data?.orderId || '');
  if (!orderId) throw new functions.https.HttpsError('invalid-argument', 'orderId is required');
  const paymentRef = db.ref(`payment_requests/${orderId}`);
  const paymentSnap = await paymentRef.once('value');
  const payment = paymentSnap.val();
  if (!payment) throw new functions.https.HttpsError('not-found', 'Payment request not found');
  if (!['pending'].includes(payment.status)) {
    if (payment.status === 'approved') return { success: true, status: 'approved', idempotent: true };
    throw new functions.https.HttpsError('failed-precondition', 'Only pending payments can be approved');
  }
  const prices = { premium99: 99, premium199: 199 };
  if (!prices[payment.plan] || Number(payment.amount) !== prices[payment.plan]) throw new functions.https.HttpsError('failed-precondition', 'Stored payment data is invalid');
  const duplicate = await db.ref('payment_requests').orderByChild('normalizedTxnId').equalTo(payment.normalizedTxnId || String(payment.txnId).trim().toUpperCase()).once('value');
  const duplicateOrders = Object.keys(duplicate.val() || {}).filter(id => id !== orderId && duplicate.val()[id]?.status === 'approved');
  if (duplicateOrders.length) throw new functions.https.HttpsError('already-exists', 'This UPI transaction is already approved on another order');
  const uid = payment.uid;
  const userRef = db.ref(`users/${uid}`);
  const userSnap = await userRef.once('value');
  const user = userSnap.val() || {};
  const fullAccess = payment.plan === 'premium199' || user.plan === 'premium199' || user.entitlements?.fullAccess === true;
  const finalPlan = fullAccess ? 'premium199' : 'premium99';
  const now = new Date().toISOString();
  await userRef.update({ plan: finalPlan, planLabel: fullAccess ? 'Premium ₹199' : 'Premium ₹99', subscriptionStatus: 'active', expiresAt: null, entitlements: { mockTests: true, fullAccess }, lastPaymentOrder: orderId, updatedAt: now });
  const record = await paymentRef.transaction(current => current && current.status === 'pending' ? { ...current, status: 'approved', approvedPlan: finalPlan, reviewedAt: now, reviewedBy: context.auth.uid, receiptId: `SMC-${orderId}`, fulfillmentAt: now } : current);
  if (!record.committed || !record.snapshot.val() || record.snapshot.val().status !== 'approved') throw new functions.https.HttpsError('aborted', 'Payment was changed by another approval');
  const userRecord = await auth.getUser(uid);
  await auth.setCustomUserClaims(uid, { ...(userRecord.customClaims || {}), premium: true, premiumPlan: finalPlan, fullAccess, subscriptionStatus: 'active' });
  await db.ref('audit').push({ uid: context.auth.uid, ev: 'admin_payment_approved', t: now, d: { targetUid: uid, orderId, plan: finalPlan, amount: payment.amount, txnId: payment.normalizedTxnId || payment.txnId, receiptId: `SMC-${orderId}` } });
  return { success: true, status: 'approved', plan: finalPlan, receiptId: `SMC-${orderId}` };
});

// Cloud Function: Admin - Set Custom Claims for admin/premium (for admin console)
exports.adminSetCustomClaims = functions.https.onCall(async (data, context) => {
  // Check admin Custom Claim
  if (!context.auth || !context.auth.token.admin) {
    throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  }

  const { targetUid, claims } = data;

  if (!targetUid || !claims) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing required fields');
  }

  try {
    // Validate claims - only allow specific fields
    const allowedClaims = ['admin', 'premium', 'premiumPlan', 'fullAccess', 'subscriptionStatus'];
    const sanitizedClaims = {};
    for (const key of allowedClaims) {
      if (claims[key] !== undefined) {
        sanitizedClaims[key] = claims[key];
      }
    }

    if (Object.keys(sanitizedClaims).length === 0) {
      throw new functions.https.HttpsError('invalid-argument', 'No valid claims provided');
    }

    // Get existing claims and merge
    const userRecord = await auth.getUser(targetUid);
    const existingClaims = userRecord.customClaims || {};
    const mergedClaims = { ...existingClaims, ...sanitizedClaims };

    await auth.setCustomUserClaims(targetUid, mergedClaims);

    // Also update user record in database for consistency
    if (sanitizedClaims.premium !== undefined) {
      await db.ref(`users/${targetUid}`).update({
        subscriptionStatus: sanitizedClaims.premium ? 'active' : 'none',
        plan: sanitizedClaims.premiumPlan || 'free',
        planLabel: sanitizedClaims.premiumPlan === 'premium199' ? 'Premium ₹199' :
                 sanitizedClaims.premiumPlan === 'premium99' ? 'Premium ₹99' : 'Free',
        entitlements: {
          mockTests: sanitizedClaims.premium === true,
          fullAccess: sanitizedClaims.fullAccess === true
        },
        updatedAt: new Date().toISOString()
      });
    }

    // Audit log
    await db.ref('audit').push({
      uid: context.auth.uid,
      ev: 'admin_custom_claims_updated',
      t: new Date().toISOString(),
      d: {
        targetUid: targetUid,
        claimsSet: sanitizedClaims
      }
    });

    return {
      success: true,
      message: 'Custom claims updated successfully',
      claims: mergedClaims
    };

  } catch (error) {
    console.error('Admin set claims error:', error);
    if (error instanceof functions.https.HttpsError) throw error;
    throw new functions.https.HttpsError('internal', 'Failed to set custom claims: ' + error.message);
  }
});

// Cloud Function: Revoke premium access (admin or automated)
exports.revokePremiumAccess = functions.https.onCall(async (data, context) => {
  // Check admin Custom Claim
  if (!context.auth || !context.auth.token.admin) {
    throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  }

  const { targetUid, reason } = data;

  if (!targetUid) {
    throw new functions.https.HttpsError('invalid-argument', 'Missing target UID');
  }

  try {
    // Get existing claims and remove premium
    const userRecord = await auth.getUser(targetUid);
    const existingClaims = userRecord.customClaims || {};

    const updatedClaims = { ...existingClaims };
    updatedClaims.premium = false;
    updatedClaims.premiumPlan = null;
    updatedClaims.fullAccess = false;
    updatedClaims.subscriptionStatus = 'none';

    await auth.setCustomUserClaims(targetUid, updatedClaims);

    // Update user record in database
    await db.ref(`users/${targetUid}`).update({
      subscriptionStatus: 'none',
      plan: 'free',
      planLabel: 'Free',
      entitlements: {
        mockTests: false,
        fullAccess: false
      },
      updatedAt: new Date().toISOString()
    });

    // Audit log
    await db.ref('audit').push({
      uid: context.auth.uid,
      ev: 'admin_premium_revoked',
      t: new Date().toISOString(),
      d: {
        targetUid: targetUid,
        reason: reason || 'Admin revocation'
      }
    });

    return {
      success: true,
      message: 'Premium access revoked successfully'
    };

  } catch (error) {
    console.error('Revoke premium error:', error);
    if (error instanceof functions.https.HttpsError) throw error;
    throw new functions.https.HttpsError('internal', 'Failed to revoke premium access: ' + error.message);
  }
});

// Cloud Function: Get user's custom claims (for client-side verification)
exports.getCustomClaims = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  try {
    const userRecord = await auth.getUser(context.auth.uid);
    return userRecord.customClaims || {};
  } catch (error) {
    console.error('Get custom claims error:', error);
    throw new functions.https.HttpsError('internal', 'Failed to get custom claims');
  }
});

// Cloud Function: Register new session and revoke previous sessions (single-session enforcement)
exports.registerSession = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const uid = context.auth.uid;
  const { deviceId, deviceInfo } = data;

  if (!deviceId) {
    throw new functions.https.HttpsError('invalid-argument', 'deviceId is required');
  }

  try {
    const now = new Date().toISOString();
    const sessionRef = db.ref(`sessions/${uid}`);
    const sessionSnap = await sessionRef.once('value');
    const sessions = sessionSnap.val() || {};

    // Check if this device already has an active session
    if (sessions[deviceId] && sessions[deviceId].active) {
      // Same device - update last seen
      await sessionRef.child(deviceId).update({
        lastSeen: now,
        deviceInfo: deviceInfo || sessions[deviceId].deviceInfo
      });
      return { success: true, message: 'Session updated', singleSession: true };
    }

    // New device - revoke all other sessions' refresh tokens
    await auth.revokeRefreshTokens(uid);

    // Mark all other sessions as revoked
    const updates = {};
    for (const [id, session] of Object.entries(sessions)) {
      if (session.active) {
        updates[`${id}/active`] = false;
        updates[`${id}/revokedAt`] = now;
        updates[`${id}/revokedBy`] = 'new_session';
      }
    }

    // Add new session
    const newSession = {
      deviceId: deviceId,
      deviceInfo: deviceInfo || 'Unknown device',
      createdAt: now,
      lastSeen: now,
      active: true,
      ip: context.rawRequest?.ip || 'unknown'
    };
    updates[deviceId] = newSession;

    await sessionRef.update(updates);

    // Audit log
    await db.ref('audit').push({
      uid: uid,
      ev: 'session_registered',
      t: now,
      d: {
        deviceId: deviceId,
        deviceInfo: deviceInfo || 'Unknown device',
        revokedSessions: Object.keys(sessions).filter(id => sessions[id].active && id !== deviceId).length
      }
    });

    // Send login notification email (async, don't wait)
    sendLoginNotification(context.auth, deviceInfo, context.rawRequest?.ip).catch(err => {
      console.error('Failed to send login notification:', err);
    });

    return {
      success: true,
      message: 'New session registered, previous sessions revoked',
      revokedCount: Object.keys(sessions).filter(id => sessions[id].active && id !== deviceId).length
    };

  } catch (error) {
    console.error('Register session error:', error);
    if (error instanceof functions.https.HttpsError) throw error;
    throw new functions.https.HttpsError('internal', 'Failed to register session: ' + error.message);
  }
});

// Cloud Function: Check if current session is still valid
exports.checkSession = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const uid = context.auth.uid;
  const { deviceId } = data;

  if (!deviceId) {
    throw new functions.https.HttpsError('invalid-argument', 'deviceId is required');
  }

  try {
    const sessionRef = db.ref(`sessions/${uid}/${deviceId}`);
    const sessionSnap = await sessionRef.once('value');
    const session = sessionSnap.val();

    if (!session) {
      return { valid: false, reason: 'session_not_found' };
    }

    if (!session.active) {
      return { valid: false, reason: 'session_revoked', revokedAt: session.revokedAt, revokedBy: session.revokedBy };
    }
    const lastSeenMs = Date.parse(session.lastSeen || session.createdAt || '');
    const nowMs = Date.now();
    if (!Number.isFinite(lastSeenMs) || nowMs - lastSeenMs >= 10 * 60 * 1000) {
      const expiredAt = new Date(nowMs).toISOString();
      await auth.revokeRefreshTokens(uid);
      await sessionRef.update({ active: false, revokedAt: expiredAt, revokedBy: 'inactivity_timeout' });
      await db.ref('audit').push({ uid, ev: 'session_expired', t: expiredAt, d: { deviceId, reason: 'inactivity_timeout' } });
      return { valid: false, reason: 'inactivity_timeout', expiredAt };
    }
    const now = new Date(nowMs).toISOString();
    await sessionRef.update({ lastSeen: now });
    return { valid: true, session: { ...session, lastSeen: now } };

  } catch (error) {
    console.error('Check session error:', error);
    if (error instanceof functions.https.HttpsError) throw error;
    throw new functions.https.HttpsError('internal', 'Failed to check session: ' + error.message);
  }
});

// Cloud Function: Force logout all sessions (admin or user-initiated)
exports.revokeAllSessions = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const uid = context.auth.uid;
  const { targetUid, reason } = data;

  // Allow admin to revoke any user's sessions, or user to revoke their own
  const isAdmin = context.auth.token.admin === true;
  const target = targetUid || uid;

  if (!isAdmin && target !== uid) {
    throw new functions.https.HttpsError('permission-denied', 'Cannot revoke other user sessions');
  }

  try {
    // Revoke all refresh tokens
    await auth.revokeRefreshTokens(target);

    // Mark all sessions as revoked in database
    const sessionsRef = db.ref(`sessions/${target}`);
    const sessionsSnap = await sessionsRef.once('value');
    const sessions = sessionsSnap.val() || {};

    const updates = {};
    const now = new Date().toISOString();
    for (const id of Object.keys(sessions)) {
      if (sessions[id].active) {
        updates[`${id}/active`] = false;
        updates[`${id}/revokedAt`] = now;
        updates[`${id}/revokedBy`] = isAdmin ? 'admin' : 'user_logout_all';
      }
    }

    if (Object.keys(updates).length > 0) {
      await sessionsRef.update(updates);
    }

    // Audit log
    await db.ref('audit').push({
      uid: isAdmin ? context.auth.uid : uid,
      ev: isAdmin ? 'admin_sessions_revoked' : 'user_sessions_revoked',
      t: now,
      d: {
        targetUid: target,
        reason: reason || 'Manual revocation',
        revokedCount: Object.keys(updates).length / 3
      }
    });

    return {
      success: true,
      message: 'All sessions revoked',
      revokedCount: Object.keys(updates).length / 3
    };

  } catch (error) {
    console.error('Revoke all sessions error:', error);
    if (error instanceof functions.https.HttpsError) throw error;
    throw new functions.https.HttpsError('internal', 'Failed to revoke sessions: ' + error.message);
  }
});