// State Management
let rawReviews = [];
let businessInfo = {};
let filteredReviews = [];
let activeTab = 'all'; // 'all', 'positive', 'moderate', 'negative'
let searchQuery = '';
let activeKeywords = []; // Array of active tag keywords
let translationCache = {}; // Cache of { reviewId: translatedText }
let addressedReviews = new Set(); // Store reviewerName + publishAt + stars to identify uniquely if reviewId is missing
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
const posBar = document.getElementById('posBar');
const modBar = document.getElementById('modBar');
const negBar = document.getElementById('negBar');
const posCountVal = document.getElementById('posCountVal');
const modCountVal = document.getElementById('modCountVal');
const negCountVal = document.getElementById('negCountVal');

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
const tabCountPos = document.getElementById('tabCountPos');
const tabCountMod = document.getElementById('tabCountMod');
const tabCountNeg = document.getElementById('tabCountNeg');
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

const toast = document.getElementById('toast');

// Realistic Google Reviews Sample Data in multiple languages
const sampleReviewsJson = {
  "businessInfo": {
    "title": "Le Petit Bistro & Café",
    "website": "https://lepetitbistrodc.com",
    "phone": "+1 202-555-9876",
    "address": "1789 Connecticut Ave NW, Washington, DC",
    "email": "contact@lepetitbistrodc.com",
    "rating": 3.8
  },
  "reviews": [
    {
      "reviewId": "rev_01",
      "reviewerName": "Jean-Pierre Dupont",
      "stars": 2,
      "text": "Le service était extrêmement lent. Nous avons attendu plus de 45 minutes pour nos plats, et la serveuse semblait impolie. La nourriture était correcte mais trop chère pour ce que c'est.",
      "publishAt": "3 days ago",
      "reviewLanguage": "fr",
      "reviewUrl": "https://maps.google.com/review/1"
    },
    {
      "reviewId": "rev_02",
      "reviewerName": "Sarah Jenkins",
      "stars": 5,
      "text": "Absolutely loved this place! The croissants are fresh, warm, and flaky. Excellent coffee and the staff is very warm and welcoming. Will definitely return!",
      "publishAt": "1 week ago",
      "reviewLanguage": "en",
      "reviewUrl": "https://maps.google.com/review/2"
    },
    {
      "reviewId": "rev_03",
      "reviewerName": "Carlos Mendoza",
      "stars": 1,
      "text": "Pésima experiencia. El gerente fue muy grosero cuando le dijimos que el pollo estaba crudo. Se negó a cambiarnos el plato. Sucio y mala higiene en los baños. Evítenlo.",
      "publishAt": "2 weeks ago",
      "reviewLanguage": "es",
      "reviewUrl": "https://maps.google.com/review/3"
    },
    {
      "reviewId": "rev_04",
      "reviewerName": "Ahmed Al-Mansoor",
      "stars": 3,
      "text": "المكان جميل والقهوة ممتازة، ولكن الخدمة بطيئة جداً والأسعار مرتفعة بشكل مبالغ فيه. الموظفون يحتاجون إلى تدريب أفضل.",
      "publishAt": "3 weeks ago",
      "reviewLanguage": "ar",
      "reviewUrl": "https://maps.google.com/review/4"
    },
    {
      "reviewId": "rev_05",
      "reviewerName": "Yuki Tanaka",
      "stars": 2,
      "text": "店内の雰囲気は良かったですが、注文した料理の提供が遅すぎました。また、お会計の時に二重請求されそうになりました。確認してよかったです。",
      "publishAt": "1 month ago",
      "reviewLanguage": "ja",
      "reviewUrl": "https://maps.google.com/review/5"
    },
    {
      "reviewId": "rev_06",
      "reviewerName": "Thomas Müller",
      "stars": 4,
      "text": "Gutes Essen und schönes Ambiente. Das Personal war freundlich, aber es war sehr voll, weshalb wir eine Weile warten mussten. Trotzdem empfehlenswert.",
      "publishAt": "1 month ago",
      "reviewLanguage": "de",
      "reviewUrl": "https://maps.google.com/review/6"
    },
    {
      "reviewId": "rev_07",
      "reviewerName": "Jessica Taylor",
      "stars": 5,
      "text": "Great spot for brunch! Had the eggs benedict and they were cooked to perfection. Highly recommend sitting outside on the patio.",
      "publishAt": "2 months ago",
      "reviewLanguage": "en",
      "reviewUrl": "https://maps.google.com/review/7"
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

// Generate unique key for a review card to identify addressed state
function getReviewKey(review) {
  if (review.reviewId) return review.reviewId;
  return `${review.reviewerName}_${review.publishAt}_${review.stars}`;
}

// Parse Scraped JSON
function processData(silent = false) {
  const inputVal = jsonInput.value.trim();
  if (!inputVal) {
    if (!silent) showToast('Please paste Google reviews JSON data first.', true);
    resetState();
    return;
  }

  try {
    const parsed = JSON.parse(inputVal);
    
    // Normalization logic for different structures
    let extractedReviews = [];
    let extractedBiz = {};

    // Structure 1: Root is object with businessInfo and reviews arrays (like our sample data)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      if (Array.isArray(parsed.reviews)) {
        extractedReviews = parsed.reviews;
        extractedBiz = parsed.businessInfo || {};
      } else if (Array.isArray(parsed.detailedReviews)) {
        extractedReviews = parsed.detailedReviews;
        extractedBiz = parsed;
      } else if (parsed.reviewerName || parsed.stars || parsed.text) {
        // Single review object
        extractedReviews = [parsed];
      } else {
        // General place object where reviews might be nested in other fields
        // Try finding arrays
        for (const key in parsed) {
          if (Array.isArray(parsed[key]) && parsed[key].length > 0 && (parsed[key][0].reviewerName || parsed[key][0].text)) {
            extractedReviews = parsed[key];
            extractedBiz = parsed;
            break;
          }
        }
        if (extractedReviews.length === 0) {
          // Just treat parsed object keys as business metadata
          extractedBiz = parsed;
        }
      }
    }
    // Structure 2: Root is array
    else if (Array.isArray(parsed)) {
      if (parsed.length > 0) {
        // Check if it's an array of businesses, where the first business has reviews
        if (Array.isArray(parsed[0].reviews)) {
          extractedReviews = parsed[0].reviews;
          extractedBiz = parsed[0];
        } else if (Array.isArray(parsed[0].detailedReviews)) {
          extractedReviews = parsed[0].detailedReviews;
          extractedBiz = parsed[0];
        } else if (parsed[0].reviewerName || parsed[0].stars || parsed[0].text) {
          // Flat array of reviews
          extractedReviews = parsed;
          // Extract business details if present on reviews themselves
          extractedBiz = {
            title: parsed[0].placeTitle || parsed[0].placeName || parsed[0].businessName || 'Google Business Listing',
            website: parsed[0].placeWebsite || parsed[0].businessWebsite || '',
            phone: parsed[0].placePhone || parsed[0].businessPhone || '',
            address: parsed[0].placeAddress || parsed[0].businessAddress || '',
            rating: parsed[0].placeRating || parsed[0].businessRating || ''
          };
        } else {
          // Multiple business listings, try searching for reviews in first
          for (let i = 0; i < parsed.length; i++) {
            if (Array.isArray(parsed[i].reviews)) {
              extractedReviews = parsed[i].reviews;
              extractedBiz = parsed[i];
              break;
            }
          }
        }
      }
    }

    if (extractedReviews.length === 0 && Object.keys(extractedBiz).length === 0) {
      if (!silent) showToast('Could not find any reviews or business details in this JSON.', true);
      return;
    }

    // Assign to state
    rawReviews = extractedReviews.map((rev, index) => {
      // Normalize review object structure
      return {
        reviewId: rev.reviewId || rev.id || `rev_${index}_${Date.now()}`,
        reviewerName: rev.reviewerName || rev.name || rev.authorName || 'Anonymous',
        reviewerNumberOfReviews: rev.reviewerNumberOfReviews || rev.reviewsCount || '',
        stars: Number(rev.stars || rev.rating || rev.reviewRating || 3),
        text: rev.text || rev.reviewText || rev.comment || '',
        publishAt: rev.publishAt || rev.publishedAt || rev.publishedAtDate || rev.date || 'Recently',
        reviewLanguage: rev.reviewLanguage || rev.language || rev.reviewLanguageCode || '',
        reviewUrl: rev.reviewUrl || rev.url || rev.link || ''
      };
    });

    // Normalize Business Info
    businessInfo = {
      title: extractedBiz.title || extractedBiz.name || extractedBiz.businessName || 'Business Listing',
      website: extractedBiz.website || extractedBiz.websiteUrl || extractedBiz.placeWebsite || '',
      phone: extractedBiz.phone || extractedBiz.phoneNumber || extractedBiz.placePhone || '',
      address: extractedBiz.address || extractedBiz.fullAddress || extractedBiz.placeAddress || extractedBiz.street || '',
      email: extractedBiz.email || (extractedBiz.emails && Array.isArray(extractedBiz.emails) ? extractedBiz.emails[0] : (extractedBiz.emails || '')),
      rating: Number(extractedBiz.rating || extractedBiz.stars || extractedBiz.score || 0)
    };

    // Auto-detect email from other fields if missing
    if (!businessInfo.email && extractedBiz.contactInfo && typeof extractedBiz.contactInfo === 'object') {
      businessInfo.email = extractedBiz.contactInfo.email || (extractedBiz.contactInfo.emails && extractedBiz.contactInfo.emails[0]);
    }

    // Refresh UI Components
    renderBusinessInfo();
    calculateStats();
    updateTabCounts();
    
    // Trigger Auto-translation queue
    queueTranslations();

    // Re-filter and render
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
  translationQueue = [];
  isTranslating = false;
  processedCount = 0;
  totalToTranslate = 0;
  
  // Reset text inputs & buttons
  avgRatingScore.textContent = '-';
  avgRatingStars.textContent = '⭐⭐⭐⭐⭐';
  posBar.style.width = '0%';
  modBar.style.width = '0%';
  negBar.style.width = '0%';
  posCountVal.textContent = '0';
  modCountVal.textContent = '0';
  negCountVal.textContent = '0';
  
  tabCountAll.textContent = '0';
  tabCountPos.textContent = '0';
  tabCountMod.textContent = '0';
  tabCountNeg.textContent = '0';
  
  filteredReviewsCount.textContent = '0';
  feedFilterSummary.textContent = '';
  
  businessInfoCard.style.display = 'none';
  translationProgressCard.style.display = 'none';
  
  copyClipboardBtn.disabled = true;
  downloadCsvBtn.disabled = true;
  downloadReportBtn.disabled = true;

  reviewsList.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon">📂</div>
      <div class="empty-text">No reviews loaded yet. Paste Google Maps JSON on the left to start analyzing.</div>
    </div>
  `;
  updateStatus('Ready to analyze');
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

// Calculate Review Statistics
function calculateStats() {
  if (rawReviews.length === 0) return;

  const total = rawReviews.length;
  let sum = 0;
  let pos = 0;
  let mod = 0;
  let neg = 0;

  rawReviews.forEach(rev => {
    sum += rev.stars;
    if (rev.stars >= 4) pos++;
    else if (rev.stars === 3) mod++;
    else neg++;
  });

  const avg = (sum / total).toFixed(1);
  avgRatingScore.textContent = avg;
  
  // Render golden stars representation
  let starsHtml = '';
  const roundedAvg = Math.round(avg);
  for (let i = 1; i <= 5; i++) {
    starsHtml += i <= roundedAvg ? '⭐' : '☆';
  }
  avgRatingStars.textContent = starsHtml;

  // Progress bars percentages
  const posPct = Math.round((pos / total) * 100);
  const modPct = Math.round((mod / total) * 100);
  const negPct = Math.round((neg / total) * 100);

  posBar.style.width = `${posPct}%`;
  modBar.style.width = `${modPct}%`;
  negBar.style.width = `${negPct}%`;

  posCountVal.textContent = `${pos} (${posPct}%)`;
  modCountVal.textContent = `${mod} (${modPct}%)`;
  negCountVal.textContent = `${neg} (${negPct}%)`;
}

// Tab Count updates
function updateTabCounts() {
  tabCountAll.textContent = rawReviews.length;
  tabCountPos.textContent = rawReviews.filter(r => r.stars >= 4).length;
  tabCountMod.textContent = rawReviews.filter(r => r.stars === 3).length;
  tabCountNeg.textContent = rawReviews.filter(r => r.stars <= 2).length;
}

// Heuristic to detect if a review is likely not English
function isProbablyNonEnglish(review) {
  const lang = review.reviewLanguage || '';
  if (lang) {
    return lang.toLowerCase().startsWith('en') === false;
  }
  
  const text = review.text || '';
  if (!text) return false;

  // Quick ASCII test: If contains characters outside standard ASCII range (Latin-1 Supplement, scripts)
  // Or check specific accented letters and scripts
  const nonEnglishRegex = /[^\x00-\x7F]/;
  const matchNonEnglishChars = nonEnglishRegex.test(text);
  
  // Simple check for extremely common foreign words if pure ASCII is used (e.g. French, Spanish, German, Tagalog)
  const commonForeignWords = /\b(el|la|los|muy|con|nous|vous|est|très|pour|avec|ist|und|nicht|sehr|mit|und|ng|mga|sa|ang)\b/i;
  
  return matchNonEnglishChars || commonForeignWords.test(text);
}

// Queue reviews for Translation
function queueTranslations() {
  // Reset Queue
  translationQueue = [];
  
  rawReviews.forEach(rev => {
    // Check cache first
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

// Process Translation Queue with Rate Limiting (600ms delay to avoid rate limit bans)
async function processTranslationQueue() {
  if (translationQueue.length === 0) {
    isTranslating = false;
    translationProgressCard.style.display = 'none';
    showToast('Auto-translation of all foreign reviews completed!');
    updateStatus('All reviews analyzed');
    filterAndRender();
    return;
  }

  isTranslating = true;
  const review = translationQueue.shift();
  const key = getReviewKey(review);
  
  try {
    // API Call to MyMemory API (Free, CORS-enabled)
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(review.text)}&langpair=auto|en`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (data && data.responseData && data.responseData.translatedText) {
      let translated = data.responseData.translatedText;
      
      // If the API failed to detect language and just returned the original, check if it's identical
      if (translated.toLowerCase() === review.text.toLowerCase()) {
        // Check if there is an alternate translation in the matches array
        if (data.matches && data.matches.length > 1) {
          const alternate = data.matches.find(m => m.translation.toLowerCase() !== review.text.toLowerCase());
          if (alternate) {
            translated = alternate.translation;
          }
        }
      }
      
      translationCache[key] = translated;
    } else {
      translationCache[key] = '[Translation Error: Empty payload]';
    }
  } catch (err) {
    console.error('Translation failed for review:', review, err);
    // Silent fail, store error so it doesn't loop infinitely, allow manual translate
    translationCache[key] = `[Translation failed. Network connection error]`;
  }

  processedCount++;
  const progressPct = Math.round((processedCount / totalToTranslate) * 100);
  transProgressBar.style.width = `${progressPct}%`;
  transProgressLabel.textContent = `Translated ${processedCount} of ${totalToTranslate} foreign reviews...`;
  
  // Real-time render update so user sees translation pop up immediately!
  filterAndRender();
  
  // 600ms Delay rate limiter
  setTimeout(processTranslationQueue, 600);
}

// Translate an individual review manually if it failed or was skipped
async function translateManual(reviewId, button) {
  const card = document.getElementById(`card-${reviewId}`);
  if (!card) return;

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
    translationCache[key] = '[Network connection error]';
    showToast('Failed to connect to translation server.', true);
  }

  button.disabled = false;
  button.textContent = 'Translate 🌐';
  filterAndRender();
}

// Apply Filter and Render Review Feed
function filterAndRender() {
  let reviews = [...rawReviews];

  // 1. Sentiment Tab Filter
  if (activeTab === 'positive') {
    reviews = reviews.filter(r => r.stars >= 4);
  } else if (activeTab === 'moderate') {
    reviews = reviews.filter(r => r.stars === 3);
  } else if (activeTab === 'negative') {
    reviews = reviews.filter(r => r.stars <= 2);
  }

  // 2. Keyword Filter Tags (OR logic across active tags)
  if (activeKeywords.length > 0) {
    reviews = reviews.filter(rev => {
      const reviewTextLower = rev.text.toLowerCase();
      const key = getReviewKey(rev);
      const translatedTextLower = (translationCache[key] || '').toLowerCase();
      
      // Check if text or translation contains ANY of the active keywords
      return activeKeywords.some(keyword => {
        return reviewTextLower.includes(keyword) || translatedTextLower.includes(keyword);
      });
    });
  }

  // 3. Custom Search Query Filter
  if (searchQuery) {
    const query = searchQuery.toLowerCase();
    reviews = reviews.filter(rev => {
      const textMatch = rev.text.toLowerCase().includes(query);
      const reviewerMatch = rev.reviewerName.toLowerCase().includes(query);
      const key = getReviewKey(rev);
      const translationMatch = (translationCache[key] || '').toLowerCase().includes(query);
      
      return textMatch || reviewerMatch || translationMatch;
    });
  }

  filteredReviews = reviews;
  filteredReviewsCount.textContent = filteredReviews.length;

  // Build filter description text
  let summaryText = [];
  if (activeTab !== 'all') {
    summaryText.push(`Rating: ${activeTab.toUpperCase()}`);
  }
  if (activeKeywords.length > 0) {
    summaryText.push(`Quick Tags Active`);
  }
  if (searchQuery) {
    summaryText.push(`Search: "${searchQuery}"`);
  }
  feedFilterSummary.textContent = summaryText.length > 0 ? `(${summaryText.join(' + ')})` : '';

  renderReviewsFeed();
}

// Render Reviews List
function renderReviewsFeed() {
  reviewsList.innerHTML = '';

  if (filteredReviews.length === 0) {
    reviewsList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <div class="empty-text">No reviews match the current filters or search terms.</div>
      </div>
    `;
    return;
  }

  filteredReviews.forEach(rev => {
    const key = getReviewKey(rev);
    const isAddressed = addressedReviews.has(key);
    const isForeign = isProbablyNonEnglish(rev);
    const translation = translationCache[key];
    
    // Determine Sentiment
    let sentimentClass = 'moderate';
    let sentimentText = 'Moderate';
    if (rev.stars >= 4) {
      sentimentClass = 'positive';
      sentimentText = 'Positive';
    } else if (rev.stars <= 2) {
      sentimentClass = 'negative';
      sentimentText = 'Negative';
    }

    // Stars render
    let starString = '★'.repeat(rev.stars) + '☆'.repeat(5 - rev.stars);

    // Initial avatar letters
    const initials = rev.reviewerName ? rev.reviewerName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : '?';

    // Review Card Element
    const card = document.createElement('div');
    card.className = `review-card ${isAddressed ? 'addressed' : ''}`;
    card.id = `card-${rev.reviewId}`;

    let translationBlockHtml = '';
    if (isForeign) {
      if (translation) {
        // Show side-by-side or stacked translated text
        translationBlockHtml = `
          <div class="translated-block">
            <span class="translation-tag">🌐 Translated to English (Auto)</span>
            <div class="translation-text">${escapeHtml(translation)}</div>
          </div>
        `;
      } else {
        // Translation is processing or has failed
        translationBlockHtml = `
          <div class="translated-block" style="background-color: var(--bg-tertiary); border-color: var(--border-color)">
            <span class="translation-tag" style="color: var(--text-tertiary)">🌐 Translation Pending...</span>
            <div style="font-size: 11px; color: var(--text-secondary)">We are translating this review automatically.</div>
          </div>
        `;
      }
    }

    card.innerHTML = `
      <div class="review-card-header">
        <div class="reviewer-profile">
          <div class="reviewer-avatar">${initials}</div>
          <div class="reviewer-meta">
            <span class="reviewer-name">${escapeHtml(rev.reviewerName)}</span>
            <span class="reviewer-sub">${escapeHtml(rev.publishAt)} ${rev.reviewerNumberOfReviews ? `• ${rev.reviewerNumberOfReviews} reviews` : ''}</span>
          </div>
        </div>
        <div class="review-stars-badge">
          <span class="stars-rating" style="color: #eab308">${starString}</span>
          <span class="sentiment-badge ${sentimentClass}">${sentimentText}</span>
        </div>
      </div>

      <div class="review-body">
        <div class="review-text">${escapeHtml(rev.text)}</div>
        ${translationBlockHtml}
      </div>

      <div class="review-card-actions">
        <label class="action-checkbox-label">
          <input type="checkbox" class="addressed-checkbox" ${isAddressed ? 'checked' : ''} data-key="${escapeHtml(key)}" />
          Addressed / Handled
        </label>
        
        <div class="card-action-links">
          <button class="card-action-link btn-copy-card-text" data-key="${escapeHtml(key)}">📋 Copy</button>
          ${isForeign && !translation ? `<button class="card-action-link btn-translate-retry" data-id="${escapeHtml(rev.reviewId)}">Retry Trans 🌐</button>` : ''}
          ${rev.reviewUrl ? `<a href="${escapeHtml(rev.reviewUrl)}" target="_blank" class="card-action-link original-link">View Review 🔗</a>` : ''}
        </div>
      </div>
    `;

    // Event listener for addressed state checkbox
    const checkbox = card.querySelector('.addressed-checkbox');
    checkbox.addEventListener('change', (e) => {
      const keyVal = e.target.getAttribute('data-key');
      if (e.target.checked) {
        addressedReviews.add(keyVal);
        card.classList.add('addressed');
      } else {
        addressedReviews.delete(keyVal);
        card.classList.remove('addressed');
      }
      updateTabCounts(); // Update tabs if counts reflect unaddressed (optional, currently tab counts show raw numbers)
    });

    // Copy text event
    const copyCardBtn = card.querySelector('.btn-copy-card-text');
    copyCardBtn.addEventListener('click', () => {
      let copyText = `Review by ${rev.reviewerName} (${rev.stars} Stars, Date: ${rev.publishAt})\n\n`;
      copyText += `Original Text: ${rev.text}\n`;
      if (translationCache[key]) {
        copyText += `Translated: ${translationCache[key]}\n`;
      }
      if (rev.reviewUrl) {
        copyText += `URL: ${rev.reviewUrl}`;
      }
      
      navigator.clipboard.writeText(copyText)
        .then(() => showToast('Review details copied to clipboard!'))
        .catch(err => showToast('Failed to copy: ' + err, true));
    });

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

// Event Listeners for Import Panel
clearBtn.addEventListener('click', () => {
  jsonInput.value = '';
  resetState();
});

loadSampleBtn.addEventListener('click', () => {
  jsonInput.value = JSON.stringify(sampleReviewsJson, null, 2);
  processData(false);
});

// Auto-process as user types or pastes
jsonInput.addEventListener('input', () => {
  processData(true);
});

// Tab Button listeners
tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeTab = btn.getAttribute('data-tab');
    filterAndRender();
  });
});

// Search input listener
searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value.trim();
  clearSearchBtn.style.display = searchQuery ? 'block' : 'none';
  filterAndRender();
});

// Clear Search input
clearSearchBtn.addEventListener('click', () => {
  searchInput.value = '';
  searchQuery = '';
  clearSearchBtn.style.display = 'none';
  filterAndRender();
});

// Massive Keyword Filter Tag buttons listener
tagBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const keywords = btn.getAttribute('data-keywords').split(',');
    
    // Toggle active state
    if (btn.classList.contains('active')) {
      btn.classList.remove('active');
      // Remove keywords of this tag from active list
      activeKeywords = activeKeywords.filter(k => !keywords.includes(k));
    } else {
      btn.classList.add('active');
      // Add keywords to active list
      activeKeywords.push(...keywords);
    }
    
    filterAndRender();
  });
});

// EXPORTER: Copy to Clipboard (Tab-separated)
copyClipboardBtn.addEventListener('click', () => {
  if (filteredReviews.length === 0) return;

  const headers = ['Reviewer Name', 'Rating (Stars)', 'Publish Date', 'Original Review Text', 'Translated Text', 'Status', 'Review URL'];
  const rows = [headers.join('\t')];

  filteredReviews.forEach(rev => {
    const key = getReviewKey(rev);
    const translation = translationCache[key] || '';
    const status = addressedReviews.has(key) ? 'Addressed' : 'Open';
    
    rows.push([
      rev.reviewerName,
      `${rev.stars} Stars`,
      rev.publishAt,
      rev.text.replace(/\n/g, ' '),
      translation.replace(/\n/g, ' '),
      status,
      rev.reviewUrl
    ].join('\t'));
  });

  const clipboardText = rows.join('\n');
  navigator.clipboard.writeText(clipboardText)
    .then(() => {
      showToast('Data copied! Ready to paste into Google Sheets (Ctrl+V).');
    })
    .catch(err => {
      showToast('Failed to copy: ' + err, true);
    });
});

// EXPORTER: Download CSV File
downloadCsvBtn.addEventListener('click', () => {
  if (filteredReviews.length === 0) return;

  const headers = ['Reviewer Name', 'Rating (Stars)', 'Publish Date', 'Original Review Text', 'Translated Text (English)', 'Status', 'Review URL'];
  const rows = [headers];

  filteredReviews.forEach(rev => {
    const key = getReviewKey(rev);
    const translation = translationCache[key] || '';
    const status = addressedReviews.has(key) ? 'Addressed' : 'Open';
    
    rows.push([
      `"${rev.reviewerName.replace(/"/g, '""')}"`,
      `"${rev.stars} Stars"`,
      `"${rev.publishAt.replace(/"/g, '""')}"`,
      `"${rev.text.replace(/"/g, '""')}"`,
      `"${translation.replace(/"/g, '""')}"`,
      `"${status}"`,
      `"${rev.reviewUrl.replace(/"/g, '""')}"`
    ]);
  });

  const csvContent = rows.map(e => e.join(",")).join("\n");
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `google_reviews_${businessInfo.title ? businessInfo.title.toLowerCase().replace(/[^a-z0-9]+/g, '_') : 'export'}_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  showToast('CSV report downloaded successfully!');
});

// EXPORTER: Download Markdown/Text Report Document
downloadReportBtn.addEventListener('click', () => {
  if (filteredReviews.length === 0) return;

  const timestamp = new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });

  let report = `# GOOGLE MAPS REVIEWS ANALYSIS REPORT\n`;
  report += `Generated on: ${timestamp}\n`;
  report += `Prepared by: Sharim Studios ReviewAnalyzer\n\n`;

  report += `========================================================================\n`;
  report += `BUSINESS PROFILE OVERVIEW\n`;
  report += `========================================================================\n`;
  report += `Business Name:  ${businessInfo.title}\n`;
  report += `Website:        ${businessInfo.website || 'Not listed'}\n`;
  report += `Phone:          ${businessInfo.phone || 'Not listed'}\n`;
  report += `Email:          ${businessInfo.email || 'Not listed'}\n`;
  report += `Address:        ${businessInfo.address || 'Not listed'}\n`;
  report += `Google Rating:  ${businessInfo.rating > 0 ? `${businessInfo.rating} / 5.0` : 'Not listed'}\n\n`;

  // Stats Summary
  const total = rawReviews.length;
  const pos = rawReviews.filter(r => r.stars >= 4).length;
  const mod = rawReviews.filter(r => r.stars === 3).length;
  const neg = rawReviews.filter(r => r.stars <= 2).length;
  
  report += `========================================================================\n`;
  report += `ANALYSIS & KEY STATS (TOTAL LOADED: ${total})\n`;
  report += `========================================================================\n`;
  report += `- Positive Reviews (4-5★):  ${pos} (${Math.round(pos/total*100)}%)\n`;
  report += `- Moderate Reviews (3★):    ${mod} (${Math.round(mod/total*100)}%)\n`;
  report += `- Negative Reviews (1-2★):  ${neg} (${Math.round(neg/total*100)}%)\n\n`;
  
  report += `Currently displaying ${filteredReviews.length} reviews matching selected filter criteria.\n\n`;

  report += `========================================================================\n`;
  report += `TARGET REVIEWS FOR ACTION (${filteredReviews.length})\n`;
  report += `========================================================================\n\n`;

  filteredReviews.forEach((rev, idx) => {
    const key = getReviewKey(rev);
    const translation = translationCache[key];
    const isForeign = isProbablyNonEnglish(rev);
    const status = addressedReviews.has(key) ? '✓ ADDRESSED / RESOLVED' : '☐ ACTION REQUIRED';

    report += `Review #${idx + 1} | ${status}\n`;
    report += `------------------------------------------------------------------------\n`;
    report += `Author:    ${rev.reviewerName}\n`;
    report += `Rating:    ${'★'.repeat(rev.stars)}${'☆'.repeat(5-rev.stars)} (${rev.stars} Stars)\n`;
    report += `Posted:    ${rev.publishAt}\n`;
    if (rev.reviewUrl) {
      report += `Link:      ${rev.reviewUrl}\n`;
    }
    report += `\n`;
    
    if (isForeign) {
      report += `[Original Review Language: ${rev.reviewLanguage.toUpperCase() || 'Detected'}]\n`;
      report += `Original Text:\n${rev.text}\n\n`;
      report += `Translated Text (English):\n${translation || 'Translating...'}\n`;
    } else {
      report += `Review Text:\n${rev.text}\n`;
    }
    
    report += `\nAction Response Notes / Draft:\n`;
    report += `[                                                                    ]\n\n`;
    report += `\n`;
  });

  report += `========================================================================\n`;
  report += `End of Report - Sharim Studios Automation Suite\n`;
  report += `========================================================================\n`;

  // Trigger download of the TXT file
  const blob = new Blob([report], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${businessInfo.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_reviews_action_report.txt`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  showToast('Text action report downloaded successfully!');
});

// Contact Modal Listeners (WhatsApp support)
const contactModal = document.getElementById('contactModal');
const openContactModalBtn = document.getElementById('openContactModalBtn');
const closeModalBtn = document.getElementById('closeModalBtn');
const contactForm = document.getElementById('contactForm');

if (openContactModalBtn && contactModal && closeModalBtn && contactForm) {
  openContactModalBtn.addEventListener('click', () => {
    contactModal.classList.add('open');
  });

  closeModalBtn.addEventListener('click', () => {
    contactModal.classList.remove('open');
  });

  contactModal.addEventListener('click', (e) => {
    if (e.target === contactModal) {
      contactModal.classList.remove('open');
    }
  });

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const clientName = document.getElementById('clientName').value.trim();
    const projectType = document.getElementById('projectType').value;
    const projectDetails = document.getElementById('projectDetails').value.trim();
    
    const messageText = `Hello Sharim Studios! I would like to inquire about a custom project.\n\nName: ${clientName}\nProject Type: ${projectType}\nDetails: ${projectDetails}`;
    const whatsappUrl = `https://wa.me/923361831110?text=${encodeURIComponent(messageText)}`;
    
    window.open(whatsappUrl, '_blank');
    
    contactForm.reset();
    contactModal.classList.remove('open');
    showToast('Redirecting to WhatsApp...');
  });
}
