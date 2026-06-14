/**
 * LeadFlow — script.js
 * ─────────────────────────────────────────────
 * Handles:
 *   1. Mobile navigation toggle
 *   2. Lead capture form with validation
 *   3. Lead quality scoring
 *   4. localStorage read/write (duplicate prevention)
 *   5. Dashboard rendering & summary counters
 * ─────────────────────────────────────────────
 */

/* ══════════════════════════════════════════════
   1. MOBILE NAVIGATION
══════════════════════════════════════════════ */

const navToggle  = document.getElementById('navToggle');
const mobileMenu = document.getElementById('mobileMenu');

// Toggle mobile menu open / closed when hamburger is clicked
navToggle.addEventListener('click', () => {
  mobileMenu.classList.toggle('open');
});

/**
 * Called from inline onclick on each mobile link.
 * Closes the menu after the user taps a link.
 */
function closeMobileMenu() {
  mobileMenu.classList.remove('open');
}


/* ══════════════════════════════════════════════
   2. UTILITY: VALIDATION HELPERS
══════════════════════════════════════════════ */

/**
 * Validates email format using a standard regex.
 * Returns true for valid email strings.
 * @param {string} email
 * @returns {boolean}
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

/**
 * Validates phone: must be exactly 10 digits (no spaces, dashes, or country code).
 * @param {string} phone
 * @returns {boolean}
 */
function isValidPhone(phone) {
  const phoneRegex = /^\d{10}$/;
  return phoneRegex.test(phone.trim());
}


/* ══════════════════════════════════════════════
   3. LEAD QUALITY SCORING
   Logic:
   - validEmail AND validPhone  → "High"
   - validEmail OR  validPhone  → "Medium"
   - neither valid              → "Low"
══════════════════════════════════════════════ */

/**
 * Returns { quality: 'High' | 'Medium' | 'Low' } for a lead.
 * @param {string} email
 * @param {string} phone
 * @returns {{ quality: string }}
 */
function scoreLeadQuality(email, phone) {
  const emailOK = isValidEmail(email);
  const phoneOK = isValidPhone(phone);

  if (emailOK && phoneOK) return { quality: 'High' };
  if (emailOK || phoneOK) return { quality: 'Medium' };
  return { quality: 'Low' };
}


/* ══════════════════════════════════════════════
   4. LOCAL STORAGE HELPERS
══════════════════════════════════════════════ */

const STORAGE_KEY = 'leadflow_leads'; // key used in localStorage

/**
 * Reads all stored leads from localStorage.
 * Returns an array of lead objects, or empty array if nothing stored.
 * @returns {Array<{name: string, email: string, phone: string, quality: string}>}
 */
function getLeads() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    // If data is somehow corrupt, return empty array
    return [];
  }
}

/**
 * Saves the leads array back to localStorage.
 * @param {Array} leads
 */
function saveLeads(leads) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
}

/**
 * Adds a new lead only if a lead with the same email does not already exist.
 * Returns true if saved, false if duplicate.
 * @param {{ name: string, email: string, phone: string, quality: string }} lead
 * @returns {boolean}
 */
function addLead(lead) {
  const leads = getLeads();

  // Duplicate check: compare emails case-insensitively
  const isDuplicate = leads.some(
    existing => existing.email.toLowerCase() === lead.email.toLowerCase()
  );

  if (isDuplicate) return false; // Signal: duplicate, not saved

  leads.push(lead);
  saveLeads(leads);
  return true; // Signal: saved successfully
}


/* ══════════════════════════════════════════════
   5. DASHBOARD RENDERING
══════════════════════════════════════════════ */

/**
 * Builds and injects table rows from localStorage leads.
 * Also updates the summary stat cards.
 */
function renderDashboard() {
  const leads     = getLeads();
  const tbody     = document.getElementById('leadsTableBody');
  const empty     = document.getElementById('tableEmpty');
  const tableCount = document.getElementById('tableCount');

  // Update stat counters
  const total  = leads.length;
  const high   = leads.filter(l => l.quality === 'High').length;
  const medium = leads.filter(l => l.quality === 'Medium').length;
  const low    = leads.filter(l => l.quality === 'Low').length;

  document.getElementById('statTotal').textContent = total;
  document.getElementById('statHigh').textContent  = high;
  document.getElementById('statMed').textContent   = medium;
  document.getElementById('statLow').textContent   = low;

  tableCount.textContent = `${total} lead${total !== 1 ? 's' : ''} captured`;

  // Clear existing rows before re-render
  tbody.innerHTML = '';

  if (total === 0) {
    // Show empty-state illustration
    empty.style.display = 'flex';
    return;
  }

  empty.style.display = 'none';

  // Build one <tr> per lead
  leads.forEach((lead, index) => {
    const tr = document.createElement('tr');

    // Choose badge class based on quality string
    const badgeClass = {
      'High'  : 'badge-high',
      'Medium': 'badge-med',
      'Low'   : 'badge-low'
    }[lead.quality] || 'badge-low';

    tr.innerHTML = `
      <td>${index + 1}</td>
      <td>${escapeHTML(lead.name)}</td>
      <td>${escapeHTML(lead.email)}</td>
      <td>${escapeHTML(lead.phone)}</td>
      <td><span class="badge ${badgeClass}">${escapeHTML(lead.quality)}</span></td>
    `;

    tbody.appendChild(tr);
  });
}

/**
 * Sanitises a string for safe HTML insertion (prevents XSS).
 * @param {string} str
 * @returns {string}
 */
function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}


/* ══════════════════════════════════════════════
   6. FORM: INLINE ERROR HELPERS
══════════════════════════════════════════════ */

/**
 * Shows an error message below the field and adds error styling.
 * @param {HTMLInputElement} input
 * @param {HTMLElement} errSpan
 * @param {string} message
 */
function showError(input, errSpan, message) {
  input.classList.add('input-error');
  errSpan.textContent = message;
}

/**
 * Clears error state from a field.
 * @param {HTMLInputElement} input
 * @param {HTMLElement} errSpan
 */
function clearError(input, errSpan) {
  input.classList.remove('input-error');
  errSpan.textContent = '';
}

/**
 * Clears all errors across the three form fields.
 */
function clearAllErrors() {
  clearError(document.getElementById('fname'),  document.getElementById('fnameErr'));
  clearError(document.getElementById('femail'), document.getElementById('femailErr'));
  clearError(document.getElementById('fphone'), document.getElementById('fphoneErr'));
}


/* ══════════════════════════════════════════════
   7. FORM: SUBMISSION HANDLER
══════════════════════════════════════════════ */

const leadForm      = document.getElementById('leadForm');
const formSuccess   = document.getElementById('formSuccess');
const submitAnotherBtn = document.getElementById('submitAnotherBtn');

leadForm.addEventListener('submit', function (e) {
  e.preventDefault(); // Prevent default page reload

  // Clear previous error states
  clearAllErrors();

  // Read values
  const nameInput  = document.getElementById('fname');
  const emailInput = document.getElementById('femail');
  const phoneInput = document.getElementById('fphone');

  const name  = nameInput.value.trim();
  const email = emailInput.value.trim();
  const phone = phoneInput.value.trim();

  // Track whether any validation fails
  let hasError = false;

  /* ── Required field: Name ── */
  if (!name) {
    showError(nameInput, document.getElementById('fnameErr'), 'Please enter your full name.');
    hasError = true;
  } else if (name.length < 2) {
    showError(nameInput, document.getElementById('fnameErr'), 'Name must be at least 2 characters.');
    hasError = true;
  }

  /* ── Required field: Email ── */
  if (!email) {
    showError(emailInput, document.getElementById('femailErr'), 'Please enter your email address.');
    hasError = true;
  } else if (!isValidEmail(email)) {
    showError(emailInput, document.getElementById('femailErr'), 'Please enter a valid email (e.g. you@company.com).');
    hasError = true;
  }

  /* ── Required field: Phone ── */
  if (!phone) {
    showError(phoneInput, document.getElementById('fphoneErr'), 'Please enter your phone number.');
    hasError = true;
  } else if (!/^\d+$/.test(phone)) {
    showError(phoneInput, document.getElementById('fphoneErr'), 'Phone number must contain digits only.');
    hasError = true;
  } else if (phone.length !== 10) {
    showError(phoneInput, document.getElementById('fphoneErr'), `Phone must be exactly 10 digits (you entered ${phone.length}).`);
    hasError = true;
  }

  // Stop here if there are validation errors
  if (hasError) return;

  /* ── Score the lead quality ── */
  const { quality } = scoreLeadQuality(email, phone);

  /* ── Try to save to localStorage ── */
  const saved = addLead({ name, email, phone, quality });

  if (!saved) {
    // Duplicate email detected
    showError(
      emailInput,
      document.getElementById('femailErr'),
      'This email has already been submitted. Duplicate leads are not stored.'
    );
    return;
  }

  /* ── Success: hide form, show success state ── */
  leadForm.style.display = 'none';
  formSuccess.classList.add('visible');

  /* ── Refresh dashboard immediately ── */
  renderDashboard();
});

/* "Submit another enquiry" button resets the form */
submitAnotherBtn.addEventListener('click', function () {
  leadForm.reset();
  clearAllErrors();
  leadForm.style.display = 'block';
  formSuccess.classList.remove('visible');
});


/* ══════════════════════════════════════════════
   8. DASHBOARD: CLEAR ALL LEADS
══════════════════════════════════════════════ */

document.getElementById('clearLeadsBtn').addEventListener('click', function () {
  // Ask for confirmation before wiping all data
  if (confirm('Are you sure you want to delete all captured leads? This cannot be undone.')) {
    localStorage.removeItem(STORAGE_KEY);
    renderDashboard();
  }
});


/* ══════════════════════════════════════════════
   9. REAL-TIME PHONE SANITISATION
   Strip any non-digit characters as user types
   so the field always shows clean digits only.
══════════════════════════════════════════════ */
document.getElementById('fphone').addEventListener('input', function () {
  // Remove any non-numeric character on the fly
  this.value = this.value.replace(/\D/g, '');
});


/* ══════════════════════════════════════════════
   10. INITIALISE ON PAGE LOAD
══════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', function () {
  // Render the dashboard with any previously saved leads
  renderDashboard();
});
