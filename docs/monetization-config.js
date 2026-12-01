/* ===== MONETIZATION CONFIG (safe defaults) =====
 * Ad network IDs, UPI donation ID, and affiliate URLs live here.
 * These are public placeholder values — replace with your real IDs
 * after signing up with the networks. No secrets here.
 */
window.SMC_MONETIZATION_CONFIG = {
  // Google AdSense publisher ID, e.g. 'ca-pub-1234567890123456'
  adsenseClient: null,
  adsterraKey: null,
  affiliate: {
    books:   { label: 'Recommended Exam Books',     url: 'https://www.amazon.in/s?k=gujarat+government+exam+books' },
    courses: { label: 'Online Prep Courses',         url: 'https://www.udemy.com/courses/search/?q=government+exam+preparation' }
  },
  donation: {
    upiId: null, // e.g. 'yourupi@okhdfcbank'
    upiName: 'SMC Exam Prep',
    note: 'Support free education content'
  }
};
