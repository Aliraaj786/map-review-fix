// State Management
let rawReviews = [];
let businessInfo = {};
let filteredReviews = [];
let activeTab = 'all'; // 'all', 'violations', 'negative', 'moderate', 'positive'
let searchQuery = '';
let activeKeywords = []; // Array of active tag keywords
let translationCache = {}; // Cache of { reviewId: translatedText }
let addressedReviews = new Set(); // Store reviewerName + publishAt + stars to track done
let reportedReviews = new Set(); // Store reported reviews keys
let translationQueue = [];
let isTranslating = false;
let processedCount = 0;
let totalToTranslate = 0;

// DOM Elements
const jsonInput = document.getElementById('jsonInput');
const clearBtn = document.getElementById('clearBtn');
const loadSampleBtn = document.getElementById('loadSampleBtn');

const avgRatingScore = document.getElementById('avgRatingScore');
const avgRatingStars = document.getElementById('avgRatingStars');
const flagBar = document.getElementById('flagBar');
const negBar = document.getElementById('negBar');
const modBar = document.getElementById('modBar');
const posBar = document.getElementById('posBar');

const flagCountVal = document.getElementById('flagCountVal');
const negCountVal = document.getElementById('negCountVal');
const modCountVal = document.getElementById('modCountVal');
const posCountVal = document.getElementById('posCountVal');

const statSpamCount = document.getElementById('statSpamCount');
const statConflictCount = document.getElementById('statConflictCount');
const statHarassCount = document.getElementById('statHarassCount');
const statDupCount = document.getElementById('statDupCount');

const translationProgressCard = document.getElementById('translationProgressCard');
const transProgressLabel = document.getElementById('transProgressLabel');
const transProgressBar = document.getElementById('transProgressBar');
const translationStatus = document.getElementById('translationStatus');

const businessInfoCard = document.getElementById('businessInfoCard');
const bizTitle = document.getElementById('bizTitle');
const bizStars = document.getElementById('bizStars');
const bizWebsite = document.getElementById('bizWebsite');
const bizPhone = document.getElementById('bizPhone');
const bizEmail = document.getElementById('bizEmail');
const bizAddress = document.getElementById('bizAddress');

const tabCountAll = document.getElementById('tabCountAll');
const tabCountViolations = document.getElementById('tabCountViolations');
const tabCountNeg = document.getElementById('tabCountNeg');
const tabCountMod = document.getElementById('tabCountMod');
const tabCountPos = document.getElementById('tabCountPos');
const tabBtns = document.querySelectorAll('.tab-btn');

const copyClipboardBtn = document.getElementById('copyClipboardBtn');
const downloadCsvBtn = document.getElementById('downloadCsvBtn');
const downloadReportBtn = document.getElementById('downloadReportBtn');

const searchInput = document.getElementById('searchInput');
const clearSearchBtn = document.getElementById('clearSearchBtn');
const tagBtns = document.querySelectorAll('.tag-btn');
const reviewsList = document.getElementById('reviewsList');
const filteredReviewsCount = document.getElementById('filteredReviewsCount');
const feedFilterSummary = document.getElementById('feedFilterSummary');

const toggleSidebarBtn = document.getElementById('toggleSidebarBtn');
const appMain = document.getElementById('appMain');
const toast = document.getElementById('toast');

// Custom Build Modal
const contactModal = document.getElementById('contactModal');
const openContactModalBtn = document.getElementById('openContactModalBtn');
const closeModalBtn = document.getElementById('closeModalBtn');
const contactForm = document.getElementById('contactForm');

// Specialized Google Content Policy violation sample data
const policyViolationSample = {
  "businessInfo": {
    "title": "Delizia Pizzeria & Grill",
    "website": "https://deliziapizzeriadc.com",
    "phone": "+1 202-555-4321",
    "address": "1200 19th St NW, Washington, DC",
    "email": "owner@deliziapizzeriadc.com",
    "rating": 3.4
  },
  "reviews": [
    {
      "reviewId": "pol_01",
      "reviewerName": "Andrés Silva",
      "stars": 1,
      "text": "Un robo total. Vayan mejor a Pizzería Romana que está a solo dos cuadras. Tienen mejores ingredientes, es más barato y la masa sí es fresca. El empleado de aquí fue un maleducado.",
      "publishAt": "Just now",
      "reviewLanguage": "es",
      "reviewUrl": "https://maps.google.com/review/1"
    },
    {
      "reviewId": "pol_02",
      "reviewerName": "Best Crypto Services",
      "stars": 5,
      "text": "Amazing pizza, but if you want to make $5000 weekly from your home contact our manager on WhatsApp at +1 917 555 0199 or visit cryptocurrencyrewards.org! Fast payouts guaranteed!",
      "publishAt": "2 hours ago",
      "reviewLanguage": "en",
      "reviewUrl": "https://maps.google.com/review/2"
    },
    {
      "reviewId": "pol_03",
      "reviewerName": "Mark Thompson",
      "stars": 1,
      "text": "The manager Steve is a total scammer and a liar. He cheated us on the bill. Steve shouldn't be working in customer service, he's a thief who steals from customers. Fire him!",
      "publishAt": "1 day ago",
      "reviewLanguage": "en",
      "reviewUrl": "https://maps.google.com/review/3"
    },
    {
      "reviewId": "pol_04",
      "reviewerName": "Luc Dubois",
      "stars": 2,
      "text": "Le service était extrêmement lent. Nous avons attendu plus d'une heure. Nourriture froide.",
      "publishAt": "3 days ago",
      "reviewLanguage": "fr",
      "reviewUrl": "https://maps.google.com/review/4"
    },
    {
      "reviewId": "pol_05",
      "reviewerName": "Anonymous Spammer",
      "stars": 5,
      "text": "Amazing pizza, but if you want to make $5000 weekly from your home contact our manager on WhatsApp at +1 917 555 0199 or visit cryptocurrencyrewards.org! Fast payouts guaranteed!",
      "publishAt": "4 days ago",
      "reviewLanguage": "en",
      "reviewUrl": "https://maps.google.com/review/5"
    },
    {
      "reviewId": "pol_06",
      "reviewerName": "Sarah Connor",
      "stars": 4,
      "text": "Pretty decent pizza and local craft beers. The crust was thin and crispy. A bit crowded on Friday nights but worth the wait.",
      "publishAt": "1 week ago",
      "reviewLanguage": "en",
      "reviewUrl": "https://maps.google.com/review/6"
    }
  ]
};

// Toast Notification Helper
function showToast(message, isError = false) {
  toast.textContent = message;
  if (isError) {
    toast.classList.add('error');
  } else {
    toast.classList.remove('error');
  }
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 4000);
}

// Update Status Indicator
function updateStatus(text, type = 'green') {
  if (translationStatus) {
    translationStatus.innerHTML = `<span class="status-dot ${type}"></span>${text}`;
  }
}

// Generate unique key for a review card to identify state
function getReviewKey(review) {
  if (review.reviewId) return review.reviewId;
  return `${review.reviewerName}_${review.publishAt}_${review.stars}`;
}

// Sidebar toggle trigger
toggleSidebarBtn.addEventListener('click', () => {
  appMain.classList.toggle('collapsed-sidebar');
});

function extractValueByPattern(obj, patterns) {
  if (!obj || typeof obj !== 'object') return undefined;
  const keys = Object.keys(obj);
  
  // Pass 1: exact match (normalized)
  for (const pattern of patterns) {
    const normalizedPattern = pattern.toLowerCase().replace(/_/g, '').replace(/ /g, '');
    const matchedKey = keys.find(k => {
      const normalizedKey = k.toLowerCase().replace(/_/g, '').replace(/ /g, '');
      return normalizedKey === normalizedPattern;
    });
    
    if (matchedKey !== undefined && obj[matchedKey] !== null && obj[matchedKey] !== undefined) {
      const val = obj[matchedKey];
      // If it's a nested object (e.g. author: { name: "..." }), try to extract sub-properties
      if (typeof val === 'object' && !Array.isArray(val)) {
        const lp = pattern.toLowerCase();
        if (lp === 'reviewer' || lp === 'author' || lp === 'user') {
          const nameVal = val.name || val.reviewerName || val.authorName || val.displayName || val.display_name || val.username;
          if (nameVal) return nameVal;
          const urlVal = val.url || val.link || val.profileUrl || val.profile_url;
          if (urlVal) return urlVal;
        }
      }
      return val;
    }
  }
  return undefined;
}

// Auto-detect review field keys by scanning multiple samples
function autoDetectKeys(reviewsArr, bizInfo) {
  const bizName = (bizInfo && (bizInfo.title || bizInfo.name || bizInfo.businessName || '')) || '';
  let nameKey = null, textKey = null, starsKey = null, dateKey = null;

  // Scan up to 10 reviews to find one with non-null values
  const samplesToCheck = reviewsArr.slice(0, Math.min(10, reviewsArr.length));
  
  for (const sample of samplesToCheck) {
    if (!sample || typeof sample !== 'object') continue;
    const sampleKeys = Object.keys(sample);
    
    for (const key of sampleKeys) {
      const val = sample[key];
      if (val === null || val === undefined) continue;
      const kNorm = key.toLowerCase().replace(/_/g, '');

      // Name detection: string, short, not URL, not hash
      if (!nameKey && typeof val === 'string' && val.trim() !== '' && val.length < 150) {
        if (!val.includes('http') && !val.match(/^[A-Za-z0-9+\/=]{20,}$/)) {
          if (kNorm.includes('name') || kNorm.includes('author') || kNorm.includes('user') || kNorm.includes('reviewer') || kNorm.includes('profile') || kNorm.includes('contributor')) {
            // Skip keys that are clearly place-level
            if (!kNorm.includes('place') && !kNorm.includes('business') && !kNorm.includes('category')) {
              if (String(val) !== String(bizName)) {
                nameKey = key;
              }
            }
          }
        }
      }

      // Text detection: string with some length
      if (!textKey && typeof val === 'string' && val.trim() !== '') {
        if (kNorm.includes('text') || kNorm.includes('comment') || kNorm.includes('body') || kNorm.includes('content') || kNorm.includes('snippet') || kNorm.includes('description')) {
          if (!kNorm.includes('id') && !kNorm.includes('url') && !kNorm.includes('link') && !kNorm.includes('response') && !kNorm.includes('owner')) {
            textKey = key;
          }
        }
      }

      // Stars detection: number 1-5
      if (!starsKey && typeof val === 'number' && val >= 1 && val <= 5 && Number.isFinite(val)) {
        if (kNorm.includes('star') || kNorm.includes('rating') || kNorm.includes('score')) {
          if (!kNorm.includes('total') && !kNorm.includes('place') && !kNorm.includes('business') && !kNorm.includes('overall')) {
            starsKey = key;
          }
        }
      }

      // Date detection
      if (!dateKey && typeof val === 'string' && val.trim() !== '') {
        if (kNorm.includes('date') || kNorm.includes('time') || kNorm.includes('publish') || kNorm.includes('created') || kNorm.includes('posted') || kNorm.includes('ago')) {
          dateKey = key;
        }
      }
    }
    
    // Stop if we found all keys
    if (nameKey && textKey && starsKey && dateKey) break;
  }
  
  return { nameKey, textKey, starsKey, dateKey };
}

// JSON Parser with normalization
function processData(silent = false) {
  const inputVal = jsonInput.value.trim();
  if (!inputVal) {
    if (!silent) showToast('Please paste Google reviews JSON data first.', true);
    resetState();
    return;
  }

  try {
    const parsed = JSON.parse(inputVal);
    
    let extractedReviews = [];
    let extractedBiz = {};

    if (parsed && typeof parsed === 'object') {
      // Case 1: Root is a single object (could contain reviews array, or be a single review, or place details)
      if (!Array.isArray(parsed)) {
        if (Array.isArray(parsed.reviews)) {
          extractedReviews = parsed.reviews;
          extractedBiz = parsed.businessInfo || parsed;
        } else if (Array.isArray(parsed.detailedReviews)) {
          extractedReviews = parsed.detailedReviews;
          extractedBiz = parsed;
        } else if (Array.isArray(parsed.reviewsData)) {
          extractedReviews = parsed.reviewsData;
          extractedBiz = parsed;
        } else {
          // Check if the object itself is a review
          const isReview = parsed.reviewerName !== undefined || parsed.name !== undefined || parsed.author !== undefined || parsed.authorName !== undefined || 
                           parsed.text !== undefined || parsed.comment !== undefined || parsed.reviewText !== undefined ||
                           parsed.stars !== undefined || parsed.rating !== undefined || parsed.reviewRating !== undefined;
                           
          if (isReview) {
            extractedReviews = [parsed];
          } else {
            extractedBiz = parsed;
          }
        }
      } 
      // Case 2: Root is an array
      else if (Array.isArray(parsed) && parsed.length > 0) {
        if (Array.isArray(parsed[0].reviews)) {
          extractedReviews = parsed[0].reviews;
          extractedBiz = parsed[0];
        } else if (Array.isArray(parsed[0].detailedReviews)) {
          extractedReviews = parsed[0].detailedReviews;
          extractedBiz = parsed[0];
        } else {
          // Check if first element contains review keys
          const first = parsed[0];
          const hasReviewKeys = first.text !== undefined || first.comment !== undefined || first.reviewText !== undefined ||
                                first.stars !== undefined || first.rating !== undefined || first.reviewRating !== undefined ||
                                first.reviewerName !== undefined || first.name !== undefined || first.authorName !== undefined || first.author !== undefined ||
                                first.reviewId !== undefined || first.id !== undefined;
                                
          if (hasReviewKeys) {
            extractedReviews = parsed;
            extractedBiz = {
              title: first.placeTitle || first.placeName || first.businessName || first.title || first.name || 'Google Business Listing',
              website: first.placeWebsite || first.businessWebsite || first.website || '',
              phone: first.placePhone || first.businessPhone || first.phone || '',
              address: first.placeAddress || first.businessAddress || first.address || first.fullAddress || '',
              rating: first.placeRating || first.businessRating || first.totalScore || first.rating || ''
            };
          } else {
            // Check other items for nested reviews
            for (let i = 0; i < parsed.length; i++) {
              if (Array.isArray(parsed[i].reviews)) {
                extractedReviews = parsed[i].reviews;
                extractedBiz = parsed[i];
                break;
              } else if (Array.isArray(parsed[i].detailedReviews)) {
                extractedReviews = parsed[i].detailedReviews;
                extractedBiz = parsed[i];
                break;
              }
            }
          }
        }
      }
    }

    if (extractedReviews.length === 0 && Object.keys(extractedBiz).length === 0) {
      if (!silent) showToast('Could not find any reviews or business details in this JSON.', true);
      return;
    }

    // Helper to find CID in URL or object
    const findCid = (obj, reviewsArr) => {
      if (obj.cid) return obj.cid;
      if (obj.placeId) return obj.placeId;
      if (obj.placeCid) return obj.placeCid;
      if (obj.place_cid) return obj.place_cid;
      if (obj.url && typeof obj.url === 'string' && obj.url.includes('cid=')) {
        const m = obj.url.match(/cid=(\d+)/);
        if (m) return m[1];
      }
      if (obj.link && typeof obj.link === 'string' && obj.link.includes('cid=')) {
        const m = obj.link.match(/cid=(\d+)/);
        if (m) return m[1];
      }
      if (reviewsArr && reviewsArr.length > 0) {
        const firstRev = reviewsArr[0];
        if (firstRev.cid) return firstRev.cid;
        if (firstRev.placeCid) return firstRev.placeCid;
        if (firstRev.place_cid) return firstRev.place_cid;
      }
      return '';
    };

    const cidVal = findCid(extractedBiz, extractedReviews);

    rawReviews = extractedReviews.map((rev, index) => {
      // Safely extract stars - prioritize review-specific keys, avoid business-level 'rating'
      let rawStars = extractValueByPattern(rev, ['stars', 'reviewRating', 'review_rating', 'reviewStars', 'review_stars', 'starRating', 'star_rating']);
      if (rawStars === undefined) {
        // Only use 'rating'/'score' if no place-level rating indicators exist on this object
        const hasPlaceRating = rev.placeRating !== undefined || rev.totalScore !== undefined || rev.placeTotalScore !== undefined;
        if (!hasPlaceRating) {
          rawStars = extractValueByPattern(rev, ['rating', 'score']);
        }
      }
      const starsVal = rawStars !== undefined ? Number(rawStars) : 3;
      const finalStars = Math.max(0, Math.min(5, Math.floor(starsVal || 3)));
      
      // Safely extract review ID
      const revId = extractValueByPattern(rev, ['reviewId', 'review_id', 'id', 'review_key']);
      const finalRevId = revId || `rev_${index}_${Date.now()}`;
      
      // Safely extract URLs
      let reviewUrl = extractValueByPattern(rev, ['reviewUrl', 'review_url', 'url', 'link', 'reviewLink', 'review_link']);
      const reviewerUrl = extractValueByPattern(rev, ['reviewerUrl', 'reviewer_url', 'authorUrl', 'author_url', 'reviewerLink', 'reviewer_link', 'authorLink', 'author_link', 'reviewerProfileUrl', 'reviewer_profile_url', 'authorProfileUrl', 'author_profile_url', 'profileUrl', 'profile_url']);
      
      const itemCid = rev.cid || rev.placeCid || rev.place_cid || cidVal;
      if (!reviewUrl && revId && itemCid) {
        reviewUrl = `https://www.google.com/maps/reviews/data=!4m8!14m7!1m6!2s${itemCid}!2m2!1i203!2i182!3m1!1s${revId}`;
      }
      
      // Reviewer name: try review-specific keys first, only use 'name' if it doesn't match business
      let reviewerName = extractValueByPattern(rev, ['reviewerName', 'reviewer_name', 'authorName', 'author_name', 'displayName', 'display_name', 'author', 'reviewer', 'user']);
      if (!reviewerName) {
        const nameVal = rev.name || rev.title;
        const knownBizName = extractedBiz.title || extractedBiz.name || extractedBiz.businessName || '';
        if (nameVal && String(nameVal) !== String(knownBizName)) {
          reviewerName = nameVal;
        }
      }
      reviewerName = reviewerName || 'Anonymous';
      const reviewerNumberOfReviews = extractValueByPattern(rev, ['reviewerNumberOfReviews', 'reviewer_number_of_reviews', 'reviewerReviewsCount', 'reviewer_reviews_count', 'authorReviewsCount']) || '';
      const text = extractValueByPattern(rev, ['text', 'reviewText', 'review_text', 'comment', 'commentText', 'comment_text', 'body', 'textTranslated', 'text_translated', 'snippet', 'content', 'reviewBody', 'review_body']) || '';
      const publishAt = extractValueByPattern(rev, ['publishAt', 'publish_at', 'publishedAt', 'published_at', 'publishedAtDate', 'date', 'publishedDate', 'published_date', 'time', 'relativeTime', 'relative_time', 'timeDescription', 'time_description', 'reviewDate', 'review_date', 'createdAt', 'created_at', 'postedAt', 'posted_at']) || 'Recently';
      const reviewLanguage = extractValueByPattern(rev, ['reviewLanguage', 'review_language', 'language', 'reviewLanguageCode', 'review_language_code', 'review_language']) || '';

      return {
        reviewId: finalRevId,
        reviewerName: String(reviewerName),
        reviewerNumberOfReviews: String(reviewerNumberOfReviews),
        stars: finalStars,
        text: String(text),
        publishAt: String(publishAt),
        reviewLanguage: String(reviewLanguage),
        reviewUrl: String(reviewUrl || ''),
        reviewerUrl: String(reviewerUrl || '')
      };
    });

    // === AUTO-DETECTION FALLBACK ===
    // If most reviews ended up as Anonymous/blank, try smart key detection
    const sampleSize = Math.min(5, rawReviews.length);
    const blankCount = rawReviews.slice(0, sampleSize).filter(r => r.reviewerName === 'Anonymous' && r.text === '').length;
    
    if (blankCount >= Math.max(1, sampleSize - 1) && rawReviews.length > 0) {
      console.warn('[ReviewModerator] Standard key detection failed. Running auto-detection...');
      console.warn('[ReviewModerator] First raw review keys:', Object.keys(extractedReviews[0]));
      console.warn('[ReviewModerator] First raw review:', extractedReviews[0]);
      
      const autoKeys = autoDetectKeys(extractedReviews, extractedBiz);
      console.warn('[ReviewModerator] Auto-detected keys:', autoKeys);
      
      if (autoKeys.nameKey || autoKeys.textKey || autoKeys.starsKey || autoKeys.dateKey) {
        rawReviews = extractedReviews.map((rev, index) => {
          const prev = rawReviews[index];
          
          let autoName = prev.reviewerName;
          if (autoKeys.nameKey && rev[autoKeys.nameKey] != null && String(rev[autoKeys.nameKey]).trim() !== '') {
            autoName = String(rev[autoKeys.nameKey]);
          }
          
          let autoText = prev.text;
          if (autoKeys.textKey && rev[autoKeys.textKey] != null) {
            autoText = String(rev[autoKeys.textKey]);
          }
          
          let autoStars = prev.stars;
          if (autoKeys.starsKey && rev[autoKeys.starsKey] != null) {
            const s = Number(rev[autoKeys.starsKey]);
            if (Number.isFinite(s)) autoStars = Math.max(0, Math.min(5, Math.floor(s)));
          }
          
          let autoDate = prev.publishAt;
          if (autoKeys.dateKey && rev[autoKeys.dateKey] != null && String(rev[autoKeys.dateKey]).trim() !== '') {
            autoDate = String(rev[autoKeys.dateKey]);
          }
          
          return { ...prev, reviewerName: autoName, text: autoText, stars: autoStars, publishAt: autoDate };
        });
        
        if (!silent) showToast(`Auto-detected keys: name=${autoKeys.nameKey || '?'}, text=${autoKeys.textKey || '?'}, stars=${autoKeys.starsKey || '?'}`);
      }
    }

    businessInfo = {
      title: extractedBiz.title || extractedBiz.name || extractedBiz.businessName || extractedBiz.placeName || 'Business Listing',
      website: extractedBiz.website || extractedBiz.websiteUrl || extractedBiz.placeWebsite || '',
      phone: extractedBiz.phone || extractedBiz.phoneNumber || extractedBiz.placePhone || '',
      address: extractedBiz.address || extractedBiz.fullAddress || extractedBiz.placeAddress || extractedBiz.street || '',
      email: extractedBiz.email || (extractedBiz.emails && Array.isArray(extractedBiz.emails) ? extractedBiz.emails[0] : (extractedBiz.emails || '')),
      rating: Number(extractedBiz.totalScore || extractedBiz.rating || extractedBiz.stars || extractedBiz.score || 0),
      cid: cidVal
    };

    if (!businessInfo.email && extractedBiz.contactInfo && typeof extractedBiz.contactInfo === 'object') {
      businessInfo.email = extractedBiz.contactInfo.email || (extractedBiz.contactInfo.emails && extractedBiz.contactInfo.emails[0]);
    }

    // Refresh UI
    renderBusinessInfo();
    
    // Stagger translation trigger
    queueTranslations();

    // Re-audit policy violations and stats
    calculateStats();
    updateTabCounts();
    filterAndRender();

    // Enable Buttons
    const hasData = rawReviews.length > 0;
    copyClipboardBtn.disabled = !hasData;
    downloadCsvBtn.disabled = !hasData;
    downloadReportBtn.disabled = !hasData;

    updateStatus(`Parsed ${rawReviews.length} reviews`);
    if (!silent) showToast(`Parsed ${rawReviews.length} reviews and business profile successfully!`);
  } catch (error) {
    console.error(error);
    if (!silent) {
      updateStatus('Error parsing JSON', 'red');
      showToast('Invalid JSON format. Please check syntax.', true);
    } else {
      updateStatus('Typing JSON...', 'amber');
    }
  }
}

// Reset State
function resetState() {
  rawReviews = [];
  businessInfo = {};
  filteredReviews = [];
  translationCache = {};
  addressedReviews.clear();
  reportedReviews.clear();
  translationQueue = [];
  isTranslating = false;
  processedCount = 0;
  totalToTranslate = 0;
  
  avgRatingScore.textContent = '-';
  avgRatingStars.textContent = '⭐⭐⭐⭐⭐';
  flagBar.style.width = '0%';
  negBar.style.width = '0%';
  modBar.style.width = '0%';
  posBar.style.width = '0%';
  
  flagCountVal.textContent = '0';
  negCountVal.textContent = '0';
  modCountVal.textContent = '0';
  posCountVal.textContent = '0';

  statSpamCount.textContent = '0';
  statConflictCount.textContent = '0';
  statHarassCount.textContent = '0';
  statDupCount.textContent = '0';
  
  tabCountAll.textContent = '0';
  tabCountViolations.textContent = '0';
  tabCountNeg.textContent = '0';
  tabCountMod.textContent = '0';
  tabCountPos.textContent = '0';
  
  filteredReviewsCount.textContent = '0';
  feedFilterSummary.textContent = '';
  
  businessInfoCard.style.display = 'none';
  translationProgressCard.style.display = 'none';
  
  copyClipboardBtn.disabled = true;
  downloadCsvBtn.disabled = true;
  downloadReportBtn.disabled = true;

  reviewsList.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon">🛡️</div>
      <div class="empty-text">No reviews loaded. Paste Google Maps Reviews JSON on the left to begin your audit.</div>
    </div>
  `;
  updateStatus('Ready to moderate');
}

// Render Business Information Profile Card
function renderBusinessInfo() {
  if (businessInfo && businessInfo.title) {
    businessInfoCard.style.display = 'block';
    bizTitle.textContent = businessInfo.title;
    
    if (businessInfo.rating > 0) {
      bizStars.innerHTML = `⭐ ${businessInfo.rating.toFixed(1)}`;
      bizStars.style.display = 'flex';
    } else {
      bizStars.style.display = 'none';
    }

    // Website
    if (businessInfo.website) {
      bizWebsite.innerHTML = `<a href="${escapeHtml(businessInfo.website)}" target="_blank">${escapeHtml(businessInfo.website)}</a>`;
      document.getElementById('bizWebsiteRow').style.display = 'flex';
    } else {
      document.getElementById('bizWebsiteRow').style.display = 'none';
    }

    // Phone
    if (businessInfo.phone) {
      bizPhone.textContent = businessInfo.phone;
      document.getElementById('bizPhoneRow').style.display = 'flex';
    } else {
      document.getElementById('bizPhoneRow').style.display = 'none';
    }

    // Email
    if (businessInfo.email && businessInfo.email.trim() !== 'No Email' && businessInfo.email.trim() !== '') {
      bizEmail.innerHTML = `<a href="mailto:${escapeHtml(businessInfo.email)}">${escapeHtml(businessInfo.email)}</a>`;
      document.getElementById('bizEmailRow').style.display = 'flex';
    } else {
      document.getElementById('bizEmailRow').style.display = 'none';
    }

    // Address
    if (businessInfo.address) {
      bizAddress.textContent = businessInfo.address;
      document.getElementById('bizAddressRow').style.display = 'flex';
    } else {
      document.getElementById('bizAddressRow').style.display = 'none';
    }
  } else {
    businessInfoCard.style.display = 'none';
  }
}

// Heuristic to detect if a review is likely not English
function isProbablyNonEnglish(review) {
  const lang = review.reviewLanguage || '';
  if (lang) {
    return lang.toLowerCase().startsWith('en') === false;
  }
  
  const text = review.text || '';
  if (!text) return false;

  const nonEnglishRegex = /[^\x00-\x7F]/;
  const matchNonEnglishChars = nonEnglishRegex.test(text);
  
  const commonForeignWords = /\b(el|la|los|muy|con|nous|vous|est|très|pour|avec|ist|und|nicht|sehr|mit|und|ng|mga|sa|ang)\b/i;
  
  return matchNonEnglishChars || commonForeignWords.test(text);
}

// Perform automated audit of Google Content Policy violations
function auditPolicyViolations(rev) {
  const violations = [];
  const text = (rev.text || '').toLowerCase();
  
  const key = getReviewKey(rev);
  const translation = (translationCache[key] || '').toLowerCase();
  
  const combinedText = `${text} ${translation}`;

  // Rule 1: Spam / Advertising (URLs, emails, WhatsApp contact, crypto, cashout claims)
  const hasUrl = /https?:\/\/[^\s]+|www\.[^\s]+|\.[a-z]{2,3}\b/gi.test(combinedText);
  const hasPhoneWhatsApp = /(\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[\s-]?\d{3}[\s-]?\d{4}|\bwhatsapp\b/gi.test(combinedText);
  const spamKeywords = /\b(crypto|income|investment|earn|profit|weekly|payout|contact our manager|visit our site|discount code|promo|telegram|join my)\b/gi.test(combinedText);
  
  if (hasUrl || hasPhoneWhatsApp || spamKeywords) {
    violations.push('Spam & Advertising');
  }

  // Rule 2: Conflict of Interest / Competitors (Mentioning other specific places, redirection)
  // Check for phrases directing users elsewhere or employee/management grievances
  const competitorKeywords = /\b(go to|better at|instead|other place|go somewhere else|competitor|competidora|vayan a|vayan mejor a)\b/gi.test(combinedText);
  const conflictKeywords = /\b(manager|employee|boss|owner|staff member|fired|hired|working in|chief)\b/gi.test(combinedText);
  
  // If a 1-2 star review has competitor redirects or employee gripes, flag it
  if (rev.stars <= 2 && (competitorKeywords || conflictKeywords)) {
    violations.push('Conflict of Interest / Competitor Grievance');
  }

  // Rule 3: Harassment / Personal Targeting (Name-calling, aggressive accusation of crimes)
  const severeHarassment = /\b(scammer|liar|thief|steals|cheat|robber|bastard|idiot|unprofessional|grosero|maleducado|estafador|mentiroso|ladrón)\b/gi.test(combinedText);
  // Pattern check: Capitalized name words in low rating reviews might target individual people
  const matchesNames = /\b(steve|pedro|john|maria|sarah|karen|alex|manager named)\b/gi.test(combinedText);
  
  if (rev.stars <= 2 && (severeHarassment || matchesNames)) {
    violations.push('Harassment & Personal Attacks');
  }

  // Rule 4: Duplicate Review content (Spam bots repeating text)
  // Checked globally against other loaded reviews
  const isDuplicate = rawReviews.some(r => r.reviewId !== rev.reviewId && r.text.trim() === rev.text.trim() && r.text.trim() !== '');
  if (isDuplicate) {
    violations.push('Duplicate Review Spam');
  }

  return violations;
}

// Calculate Statistics and Audit Totals
function calculateStats() {
  if (rawReviews.length === 0) return;

  const total = rawReviews.length;
  let sum = 0;
  let pos = 0;
  let mod = 0;
  let neg = 0;
  let flags = 0;
  
  let spamCount = 0;
  let conflictCount = 0;
  let harassCount = 0;
  let dupCount = 0;

  rawReviews.forEach(rev => {
    sum += rev.stars;
    if (rev.stars >= 4) pos++;
    else if (rev.stars === 3) mod++;
    else neg++;

    // Policy Audit
    const violations = auditPolicyViolations(rev);
    if (violations.length > 0) {
      flags++;
      violations.forEach(v => {
        if (v.includes('Spam')) spamCount++;
        if (v.includes('Conflict')) conflictCount++;
        if (v.includes('Harassment')) harassCount++;
        if (v.includes('Duplicate')) dupCount++;
      });
    }
  });

  const avg = (sum / total).toFixed(1);
  avgRatingScore.textContent = avg;
  
  let starsHtml = '';
  const roundedAvg = Math.round(avg);
  for (let i = 1; i <= 5; i++) {
    starsHtml += i <= roundedAvg ? '⭐' : '☆';
  }
  avgRatingStars.textContent = starsHtml;

  // Render bars
  const posPct = Math.round((pos / total) * 100);
  const modPct = Math.round((mod / total) * 100);
  const negPct = Math.round((neg / total) * 100);
  const flagPct = Math.round((flags / total) * 100);

  posBar.style.width = `${posPct}%`;
  modBar.style.width = `${modPct}%`;
  negBar.style.width = `${negPct}%`;
  flagBar.style.width = `${flagPct}%`;

  posCountVal.textContent = `${pos} (${posPct}%)`;
  modCountVal.textContent = `${mod} (${modPct}%)`;
  negCountVal.textContent = `${neg} (${negPct}%)`;
  flagCountVal.textContent = `${flags} (${flagPct}%)`;

  // Violation Audit Totals
  statSpamCount.textContent = spamCount;
  statConflictCount.textContent = conflictCount;
  statHarassCount.textContent = harassCount;
  statDupCount.textContent = dupCount;
}

// Update Tab Counts
function updateTabCounts() {
  tabCountAll.textContent = rawReviews.length;
  tabCountPos.textContent = rawReviews.filter(r => r.stars >= 4).length;
  tabCountMod.textContent = rawReviews.filter(r => r.stars === 3).length;
  tabCountNeg.textContent = rawReviews.filter(r => r.stars <= 2).length;
  
  // Calculate Violations count
  const violationReviews = rawReviews.filter(rev => auditPolicyViolations(rev).length > 0);
  tabCountViolations.textContent = violationReviews.length;
}

// Queue translations
function queueTranslations() {
  translationQueue = [];
  rawReviews.forEach(rev => {
    const key = getReviewKey(rev);
    if (translationCache[key]) return;

    if (isProbablyNonEnglish(rev)) {
      translationQueue.push(rev);
    }
  });

  if (translationQueue.length > 0) {
    totalToTranslate = translationQueue.length;
    processedCount = 0;
    
    translationProgressCard.style.display = 'flex';
    transProgressLabel.textContent = `Translating ${totalToTranslate} foreign reviews to English...`;
    transProgressBar.style.width = '0%';
    
    updateStatus(`Translating ${totalToTranslate} reviews...`, 'indigo');
    
    if (!isTranslating) {
      processTranslationQueue();
    }
  } else {
    translationProgressCard.style.display = 'none';
    updateStatus('All reviews analyzed');
  }
}

// Staggered translate queue runner
async function processTranslationQueue() {
  if (translationQueue.length === 0) {
    isTranslating = false;
    translationProgressCard.style.display = 'none';
    showToast('Auto-translation of all foreign reviews completed!');
    updateStatus('All reviews analyzed');
    
    // Recalculate stats and audit flags (since translation text is now loaded and can trigger filters)
    calculateStats();
    updateTabCounts();
    filterAndRender();
    return;
  }

  isTranslating = true;
  const review = translationQueue.shift();
  const key = getReviewKey(review);
  
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(review.text)}&langpair=auto|en`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (data && data.responseData && data.responseData.translatedText) {
      let translated = data.responseData.translatedText;
      if (translated.toLowerCase() === review.text.toLowerCase()) {
        if (data.matches && data.matches.length > 1) {
          const alternate = data.matches.find(m => m.translation.toLowerCase() !== review.text.toLowerCase());
          if (alternate) {
            translated = alternate.translation;
          }
        }
      }
      translationCache[key] = translated;
    } else {
      translationCache[key] = '[Translation Error]';
    }
  } catch (err) {
    console.error('Translation failed:', err);
    translationCache[key] = `[Translation failed]`;
  }

  processedCount++;
  const progressPct = Math.round((processedCount / totalToTranslate) * 100);
  transProgressBar.style.width = `${progressPct}%`;
  transProgressLabel.textContent = `Translated ${processedCount} of ${totalToTranslate} foreign reviews...`;
  
  // Real-time UI refresh
  calculateStats();
  updateTabCounts();
  filterAndRender();
  
  setTimeout(processTranslationQueue, 600);
}

// Manual translation trigger
async function translateManual(reviewId, button) {
  const rev = rawReviews.find(r => r.reviewId === reviewId);
  if (!rev) return;

  button.disabled = true;
  button.textContent = 'Translating...';

  const key = getReviewKey(rev);

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(rev.text)}&langpair=auto|en`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (data && data.responseData && data.responseData.translatedText) {
      translationCache[key] = data.responseData.translatedText;
      showToast('Translation successful!');
    } else {
      translationCache[key] = '[Translation service unavailable]';
      showToast('Could not fetch translation.', true);
    }
  } catch (err) {
    translationCache[key] = '[Network error]';
    showToast('Failed to connect to translation server.', true);
  }

  button.disabled = false;
  button.textContent = 'Translate 🌐';
  
  calculateStats();
  updateTabCounts();
  filterAndRender();
}

// Appeal text template generator for Google Maps Business appeal
function generateAppealTemplate(rev, violations) {
  let reasonsList = violations.map(v => `- ${v}`).join('\n');
  return `Google Maps Policy Violation Report
--------------------------------------------------
To: Google Maps Support / Review Moderation Team
Subject: Flag Removal Request - Policy Violating Review

I am writing to formally request the audit and removal of a review that violates Google's Prohibited and Restricted Content policies.

[REVIEW DETAILS]
- Reviewer: ${rev.reviewerName}
- Rating:   ${rev.stars} Star(s)
- Date:     ${rev.publishAt}
- Link:     ${rev.reviewUrl || 'Link not supplied'}

[VIOLATION IDENTIFIED]
The content of this review infringes upon the following Google Content Guidelines:
${reasonsList}

[EVIDENCE / CONTEXT]
- Original Text:
"${rev.text}"
${translationCache[getReviewKey(rev)] ? `\n- English Translation (Auto):\n"${translationCache[getReviewKey(rev)]}"` : ''}

[APPEAL RATIONALE]
${violations.map(v => {
  if (v.includes('Spam')) {
    return `* Spam Policy Violation: The review includes promotional content, contact phone numbers/URLs, or advertising text which is strictly forbidden under Google's guidelines.`;
  } else if (v.includes('Conflict')) {
    return `* Conflict of Interest Policy Violation: The review explicitly steers customers toward competitors ("competitor redirects") or describes employer-employee grievances, which violate Google's guidelines prohibiting competitor reviews or disgruntled employee complaints.`;
  } else if (v.includes('Harassment')) {
    return `* Harassment Policy Violation: The review targets specific staff members by name ("personal targeting") and utilizes abusive name-calling ("liar", "scammer", "thief") to defame the staff, violating guidelines regarding harassment, bullying, and personal attacks.`;
  } else if (v.includes('Duplicate')) {
    return `* Duplicate content Violation: The review text is identical to another review in this listing, suggesting automated/bot-generated spam behavior.`;
  }
  return '';
}).filter(t => t !== '').join('\n\n')}

Please audit this listing and remove the review to keep Google Maps business ratings fair and secure.

Thank you.`;
}

// Filter reviews and render list
function filterAndRender() {
  let reviews = [...rawReviews];

  // 1. Tab filtering
  if (activeTab === 'positive') {
    reviews = reviews.filter(r => r.stars >= 4);
  } else if (activeTab === 'moderate') {
    reviews = reviews.filter(r => r.stars === 3);
  } else if (activeTab === 'negative') {
    reviews = reviews.filter(r => r.stars <= 2);
  } else if (activeTab === 'violations') {
    reviews = reviews.filter(r => auditPolicyViolations(r).length > 0);
  }

  // 2. Keyword Filter Pills
  if (activeKeywords.length > 0) {
    reviews = reviews.filter(rev => {
      const textLower = rev.text.toLowerCase();
      const translationLower = (translationCache[getReviewKey(rev)] || '').toLowerCase();
      
      return activeKeywords.some(kw => {
        return textLower.includes(kw) || translationLower.includes(kw);
      });
    });
  }

  // 3. Custom search query
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    reviews = reviews.filter(rev => {
      const matchText = rev.text.toLowerCase().includes(q);
      const matchName = rev.reviewerName.toLowerCase().includes(q);
      const matchTrans = (translationCache[getReviewKey(rev)] || '').toLowerCase().includes(q);
      return matchText || matchName || matchTrans;
    });
  }

  filteredReviews = reviews;
  filteredReviewsCount.textContent = filteredReviews.length;

  let summaryText = [];
  if (activeTab !== 'all') {
    summaryText.push(`Filter: ${activeTab.toUpperCase()}`);
  }
  if (activeKeywords.length > 0) {
    summaryText.push(`Complaint Tags Active`);
  }
  if (searchQuery) {
    summaryText.push(`Search: "${searchQuery}"`);
  }
  feedFilterSummary.textContent = summaryText.length > 0 ? `(${summaryText.join(' + ')})` : '';

  renderReviewsFeed();
}

// Render dynamic audit feed cards
function renderReviewsFeed() {
  reviewsList.innerHTML = '';

  if (filteredReviews.length === 0) {
    reviewsList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <div class="empty-text">No reviews match your filter parameters.</div>
      </div>
    `;
    return;
  }

  filteredReviews.forEach(rev => {
    const key = getReviewKey(rev);
    const isAddressed = addressedReviews.has(key);
    const isReported = reportedReviews.has(key);
    const isForeign = isProbablyNonEnglish(rev);
    const translation = translationCache[key];
    
    // Policy violations check
    const violations = auditPolicyViolations(rev);
    
    // Sentiment
    let sentimentClass = 'moderate';
    let sentimentText = 'Moderate';
    if (rev.stars >= 4) {
      sentimentClass = 'positive';
      sentimentText = 'Positive';
    } else if (rev.stars <= 2) {
      sentimentClass = 'negative';
      sentimentText = 'Negative';
    }

    const starsNum = Math.max(0, Math.min(5, Math.floor(Number(rev.stars) || 3)));
    let starString = '<span style="color:#eab308">'.concat('★'.repeat(starsNum), '</span><span style="color:#3f3f46">'.concat('★'.repeat(5 - starsNum), '</span>'));
    const initials = rev.reviewerName ? rev.reviewerName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '?';

    // Render Policy Badges inside card
    let badgesHtml = '';
    if (violations.length > 0) {
      badgesHtml = `
        <div class="card-policy-badges">
          ${violations.map(v => `<span class="policy-violation-badge">🚩 ${v.toUpperCase()}</span>`).join('')}
        </div>
      `;
    }

    // Render original vs translated text columns (Side-by-side)
    let bodyHtml = '';
    const hasText = rev.text && rev.text.trim() !== '';
    const displayedText = hasText ? escapeHtml(rev.text) : '<span style="color: var(--text-tertiary); font-style: italic;">(No review text comment provided)</span>';
    
    if (isForeign && hasText) {
      if (translation) {
        bodyHtml = `
          <div class="review-text-columns">
            <div class="column-original">
              <span class="column-header">Original Review (${rev.reviewLanguage.toUpperCase() || 'Auto'})</span>
              <span class="review-text" style="font-style: italic; color: var(--text-secondary);">${escapeHtml(rev.text)}</span>
            </div>
            <div class="column-translated">
              <span class="column-header">English Translation (Auto)</span>
              <span class="review-text">${escapeHtml(translation)}</span>
            </div>
          </div>
        `;
      } else {
        bodyHtml = `
          <div class="review-text-columns">
            <div class="column-original">
              <span class="column-header">Original Review</span>
              <span class="review-text">${escapeHtml(rev.text)}</span>
            </div>
            <div class="column-translated">
              <span class="column-header" style="color: var(--text-tertiary)">Translating... 🌐</span>
              <span class="review-text" style="color: var(--text-tertiary)">Retrieving English translation...</span>
            </div>
          </div>
        `;
      }
    } else {
      bodyHtml = `
        <div class="review-text">${displayedText}</div>
      `;
    }

    const card = document.createElement('div');
    card.className = 'review-card';
    card.id = `card-${rev.reviewId}`;

    const nameHtml = rev.reviewerUrl ? `<a href="${escapeHtml(rev.reviewerUrl)}" target="_blank" class="reviewer-name-link">${escapeHtml(rev.reviewerName)}</a>` : escapeHtml(rev.reviewerName);

    card.innerHTML = `
      <div class="review-card-header">
        <div class="reviewer-profile">
          <div class="reviewer-avatar">${initials}</div>
          <div class="reviewer-meta">
            <span class="reviewer-name">${nameHtml}</span>
            <span class="reviewer-sub">${escapeHtml(rev.publishAt)} ${rev.reviewerNumberOfReviews ? `• ${rev.reviewerNumberOfReviews} reviews` : ''}</span>
          </div>
        </div>
        <div class="review-stars-badge">
          <span class="stars-rating">${starString}</span>
          <span class="sentiment-badge ${sentimentClass}">${sentimentText}</span>
        </div>
      </div>

      ${badgesHtml}
      
      <div class="review-body">
        ${bodyHtml}
      </div>

      <div class="review-card-actions">
        <div class="card-action-links">
          <button class="card-action-link btn-copy-card-text" data-key="${escapeHtml(key)}">📋 Copy Details</button>
          ${violations.length > 0 ? `<button class="card-action-link btn-appeal-copy" data-key="${escapeHtml(key)}">🚩 Copy Appeal Template</button>` : ''}
          ${isForeign && !translation ? `<button class="card-action-link btn-translate-retry" data-id="${escapeHtml(rev.reviewId)}">Retry Translation 🌐</button>` : ''}
          ${(rev.reviewerUrl || rev.reviewUrl) ? `<a href="${escapeHtml(rev.reviewerUrl || rev.reviewUrl)}" target="_blank" class="card-action-link original-link" style="color: var(--accent-indigo); border-color: var(--accent-indigo-border); background-color: var(--accent-indigo-bg);">Reviewer Profile 👤</a>` : ''}
        </div>
      </div>
    `;


    // Copy details button
    const copyCardBtn = card.querySelector('.btn-copy-card-text');
    copyCardBtn.addEventListener('click', () => {
      let copyText = `Google Review details for removal consideration:\n`;
      copyText += `Reviewer Name: ${rev.reviewerName}\n`;
      copyText += `Stars Rating:  ${rev.stars} Stars\n`;
      copyText += `Date Posted:   ${rev.publishAt}\n`;
      copyText += `Original Content: "${rev.text}"\n`;
      if (translationCache[key]) {
        copyText += `Translation (English): "${translationCache[key]}"\n`;
      }
      if (violations.length > 0) {
        copyText += `Detected Guideline Violations: ${violations.join(', ')}\n`;
      }
      if (rev.reviewUrl) {
        copyText += `Appeal Target URL: ${rev.reviewUrl}\n`;
      }
      
      navigator.clipboard.writeText(copyText)
        .then(() => showToast('Review details copied!'))
        .catch(err => showToast('Failed to copy details: ' + err, true));
    });

    // Copy Google Appeal Template button
    const appealBtn = card.querySelector('.btn-appeal-copy');
    if (appealBtn) {
      appealBtn.addEventListener('click', () => {
        const appealText = generateAppealTemplate(rev, violations);
        navigator.clipboard.writeText(appealText)
          .then(() => showToast('Appeals template copied! Paste into Google Appeal Manager.'))
          .catch(err => showToast('Failed to copy: ' + err, true));
      });
    }

    // Manual Retry translation event
    const retryBtn = card.querySelector('.btn-translate-retry');
    if (retryBtn) {
      retryBtn.addEventListener('click', (e) => {
        translateManual(rev.reviewId, e.target);
      });
    }

    reviewsList.appendChild(card);
  });
}

// Escape HTML utility
function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Input Panel Event Listeners
clearBtn.addEventListener('click', () => {
  jsonInput.value = '';
  resetState();
});

loadSampleBtn.addEventListener('click', () => {
  jsonInput.value = JSON.stringify(policyViolationSample, null, 2);
  processData(false);
});

jsonInput.addEventListener('input', () => {
  processData(true);
});

// Tab Buttons navigation
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeTab = btn.getAttribute('data-tab');
    filterAndRender();
  });
});

// Search input controller
searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value.trim();
  clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
  filterAndRender();
});

clearSearchBtn.addEventListener('click', () => {
  searchInput.value = '';
  searchQuery = '';
  clearSearchBtn.style.display = 'none';
  filterAndRender();
});

// Filter category tag buttons
tagBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const keywords = btn.getAttribute('data-keywords').split(',');
    
    if (btn.classList.contains('active')) {
      btn.classList.remove('active');
      activeKeywords = activeKeywords.filter(k => !keywords.includes(k));
    } else {
      btn.classList.add('active');
      activeKeywords.push(...keywords);
    }
    
    filterAndRender();
  });
});

// EXPORTER: Copy table content (Tab-separated)
copyClipboardBtn.addEventListener('click', () => {
  if (filteredReviews.length === 0) return;

  const headers = ['Reviewer Name', 'Stars', 'Date', 'Original Content', 'Translated Content (English)', 'Policy Violations', 'Audit Status', 'Google Map URL'];
  const rows = [headers.join('\t')];

  filteredReviews.forEach(rev => {
    const key = getReviewKey(rev);
    const translation = translationCache[key] || '';
    const violations = auditPolicyViolations(rev).join(', ') || 'None';
    
    const statusText = violations !== 'None' ? 'Violation Candidate 🚩' : 'Clean';
    
    rows.push([
      rev.reviewerName,
      `${rev.stars} Stars`,
      rev.publishAt,
      rev.text.replace(/\n/g, ' '),
      translation.replace(/\n/g, ' '),
      violations,
      statusText,
      rev.reviewUrl
    ].join('\t'));
  });

  const text = rows.join('\n');
  navigator.clipboard.writeText(text)
    .then(() => showToast('Tab-separated spreadsheet values copied! Press Ctrl+V in Google Sheets.'))
    .catch(err => showToast('Failed to copy: ' + err, true));
});

// EXPORTER: Download CSV File
downloadCsvBtn.addEventListener('click', () => {
  if (filteredReviews.length === 0) return;

  const headers = ['Reviewer Name', 'Stars', 'Date', 'Original Content', 'Translated Content (English)', 'Policy Violations', 'Audit Status', 'Google Map URL'];
  const rows = [headers];

  filteredReviews.forEach(rev => {
    const key = getReviewKey(rev);
    const translation = translationCache[key] || '';
    const violations = auditPolicyViolations(rev).join(', ') || 'None';
    
    const statusText = violations !== 'None' ? 'Violation Candidate' : 'Clean';

    rows.push([
      `"${rev.reviewerName.replace(/"/g, '""')}"`,
      `"${rev.stars} Stars"`,
      `"${rev.publishAt.replace(/"/g, '""')}"`,
      `"${rev.text.replace(/"/g, '""')}"`,
      `"${translation.replace(/"/g, '""')}"`,
      `"${violations}"`,
      `"${statusText}"`,
      `"${rev.reviewUrl.replace(/"/g, '""')}"`
    ]);
  });

  const csvContent = rows.map(e => e.join(",")).join("\n");
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `google_reviews_audit_${businessInfo.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  showToast('CSV Audit Sheet downloaded!');
});

// EXPORTER: Download Markdown Removal Report with Appeal Templates
downloadReportBtn.addEventListener('click', () => {
  if (filteredReviews.length === 0) return;

  const timestamp = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  let report = `# GOOGLE MAPS REVIEWS REMOVAL AUDIT REPORT\n`;
  report += `Generated on: ${timestamp}\n`;
  report += `Audit Scope:  Policy Violating Reviews\n\n`;

  report += `========================================================================\n`;
  report += `BUSINESS PROFILE OVERVIEW\n`;
  report += `========================================================================\n`;
  report += `Business Name:  ${businessInfo.title}\n`;
  report += `Website:        ${businessInfo.website || 'Not listed'}\n`;
  report += `Phone:          ${businessInfo.phone || 'Not listed'}\n`;
  report += `Email:          ${businessInfo.email || 'Not listed'}\n`;
  report += `Address:        ${businessInfo.address || 'Not listed'}\n`;
  report += `Rating score:   ${businessInfo.rating > 0 ? `${businessInfo.rating} / 5.0` : 'Not listed'}\n\n`;

  // Stats
  const total = rawReviews.length;
  const violationReviews = rawReviews.filter(rev => auditPolicyViolations(rev).length > 0);
  
  report += `========================================================================\n`;
  report += `AUDIT COUNTS SUMMARY\n`;
  report += `========================================================================\n`;
  report += `- Total Scraped Reviews:        ${total}\n`;
  report += `- Flagged Removal Candidates:   ${violationReviews.length} (${Math.round(violationReviews.length/total*100)}% of batch)\n\n`;
  
  report += `Below are the ${filteredReviews.length} reviews matching your current filters, detailing Google Content Policy violations and appeal copy-paste reports.\n\n`;

  report += `========================================================================\n`;
  report += `DETAILED REMOVAL CANDIDATES\n`;
  report += `========================================================================\n\n`;

  filteredReviews.forEach((rev, idx) => {
    const key = getReviewKey(rev);
    const translation = translationCache[key];
    const violations = auditPolicyViolations(rev);
    const hasViolations = violations.length > 0;
    
    const hasViolationsForStatus = violations.length > 0;
    const statusText = hasViolationsForStatus ? '🚩 VIOLATION CANDIDATE' : '☐ CLEAN';

    report += `Case Entry #${idx + 1} | ${statusText}\n`;
    report += `------------------------------------------------------------------------\n`;
    report += `Reviewer:    ${rev.reviewerName}\n`;
    report += `Rating:      ${'★'.repeat(rev.stars)}${'☆'.repeat(5-rev.stars)} (${rev.stars} Stars)\n`;
    report += `Date Posted: ${rev.publishAt}\n`;
    if (rev.reviewUrl) {
      report += `Maps URL:    ${rev.reviewUrl}\n`;
    }
    report += `\n`;
    
    if (isProbablyNonEnglish(rev)) {
      report += `[Original Review text - Translated from ${rev.reviewLanguage.toUpperCase() || 'foreign language'}]\n`;
      report += `Original:\n"${rev.text}"\n\n`;
      report += `Translation:\n"${translation || 'Translation not loaded'}"\n\n`;
    } else {
      report += `Review Text:\n"${rev.text}"\n\n`;
    }

    if (hasViolations) {
      report += `Identified Google Policy Violations:\n`;
      violations.forEach(v => {
        report += `  - ${v}\n`;
      });
      report += `\n`;
      
      report += `Google Appeal Template:\n`;
      report += `--------------------------------------------------\n`;
      report += generateAppealTemplate(rev, violations);
      report += `\n--------------------------------------------------\n`;
    } else {
      report += `Policy Analysis: No automatic violations detected (Manual review recommended).\n`;
    }
    
    report += `\n\n`;
  });

  report += `========================================================================\n`;
  report += `End of removal audit report\n`;
  report += `========================================================================\n`;

  const blob = new Blob([report], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `google_maps_reviews_removal_report_${businessInfo.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.txt`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  showToast('Removal action report downloaded successfully!');
});
