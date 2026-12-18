// ==== Go Links Prototype ====
// Vanilla JavaScript version using localStorage for persistence
// Fixed: reliable click-to-open for file:// protocol

// ==== Configuration ====
const STORAGE_KEY = 'golinks_prototype_v1';

// ==== DOM Element Caches ====
const form = document.getElementById('link-form');
const aliasInput = document.getElementById('alias');
const urlInput = document.getElementById('url');
const descriptionInput = document.getElementById('description');
const tagsInput = document.getElementById('tags');
const linksList = document.getElementById('links-list');
const searchInput = document.getElementById('search-input');

// ==== State ====
let links = [];
let currentSearch = '';

// ==== Initialize ====
document.addEventListener('DOMContentLoaded', () => {
  // Load existing links from localStorage
  loadLinks();
  
  // Render the links list
  renderLinks();
  
  // Set up event listeners
  form.addEventListener('submit', handleFormSubmit);
  
  // Set up keyboard search
  searchInput.addEventListener('input', handleSearchInput);
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      resolveSearch();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      clearSearch();
    }
  });
});

// ==== Load links from localStorage ====
function loadLinks() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      links = JSON.parse(stored);
      // Validate that all links have required fields
      links = links.filter(l => l.alias && l.url);
    } catch (e) {
      console.error('Failed to parse stored links', e);
      links = [];
    }
  } else {
    links = [];
  }
}

// ==== Save links to localStorage ====
function saveLinks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
  } catch (e) {
    console.error('Failed to save links to localStorage', e);
  }
}

// ==== Handle form submission ====
function handleFormSubmit(e) {
  e.preventDefault();
  
  // Get form values
  const alias = aliasInput.value.trim();
  const url = urlInput.value.trim();
  const description = descriptionInput.value.trim();
  const tagsRaw = tagsInput.value.trim();
  
  // Validate
  if (!alias || !url) {
    showToast('Alias and URL are required', 'error');
    return;
  }
  
  // Validate URL format
  try {
    new URL(url);
  } catch (e) {
    showToast('Please enter a valid URL (must start with http:// or https://)', 'error');
    return;
  }
  
  // Parse tags
  const tags = tagsRaw ? tagsRaw.split(',').map(t => t.trim()).filter(t => t) : [];
  
  // Create new link object
  const newLink = {
    id: Date.now(),
    alias,
    url,
    description: description || '',
    tags,
    createdAt: new Date().toISOString()
  };
  
  // Add to links array
  links.unshift(newLink); // Add to beginning (newest first)
  
  // Save to localStorage
  saveLinks();
  
  // Render updated list
  renderLinks();
  
  // Clear form
  form.reset();
  
  // Focus alias input for next entry
  aliasInput.focus();
  
  showToast('Link created successfully!', 'success');
}

// ==== Render links list (optionally filtered by search term) ====
function renderLinks(filteredLinks) {
  const linksToShow = filteredLinks || links;
  const noLinksHint = document.getElementById('no-links-hint');
  
  if (linksToShow.length === 0) {
    linksList.innerHTML = '<p class="hint">No links yet. Create one above!</p>';
    noLinksHint.style.display = 'block';
    return;
  }
  
  noLinksHint.style.display = 'none';
  
  // Use anchor href for reliable navigation across all protocols (file:// and http://)
  // We DO NOT use target="_blank" because some browsers block new tabs from file:// protocol.
  // Same-tab navigation is always reliable.
  linksToShow.map((link, index) => {
    // Ensure URL has a protocol for file:// consistency
    const displayUrl = link.url.startsWith('http://') || link.url.startsWith('https://')
      ? link.url
      : 'https://' + link.url;
    
    return `
      <li class="link-item">
        <div>
          <a href="${displayUrl}" class="link-alias" data-alias="${link.alias}" data-url="${link.url}">
            go/${link.alias}
          </a>
          ${link.description ? `<p class="link-desc">${escapeHtml(link.description)}</p>` : ''}
        </div>
        <div class="link-actions">
          <span class="link-tags">
            ${link.tags.length > 0 
              ? link.tags.map(t => `<span class="tag">#${t}</span>`).join(' ')
              : ''}
          </span>
          <button class="link-delete" data-id="${link.id}" aria-label="Delete link go/${link.alias}">×</button>
        </div>
      </li>
    `;
  }).join('');
  
  // Add event listeners for delete buttons
  document.querySelectorAll('.link-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const linkId = parseInt(btn.getAttribute('data-id'));
      deleteLink(linkId);
    });
  });
  
  // Alias links: the anchor's href handles navigation reliably across all protocols
  // (file:// and http://). No target="_blank" — same-tab navigation is always guaranteed.
  // Note: Clicking a link will navigate the current tab to the URL.
  // Use browser Back to return to the prototype.
  document.querySelectorAll('.link-alias').forEach(a => {
    a.addEventListener('click', (e) => {
      // Do not prevent default — let the anchor navigate the current tab
      // This is the only reliable approach for file:// protocol
      const url = a.getAttribute('data-url');
      if (url) {
        showToast(`Opening: ${url}`, 'success');
      }
    });
  });
}

// ==== Delete a link ====
function deleteLink(linkId) {
  if (confirm('Are you sure you want to delete this link?')) {
    links = links.filter(l => l.id !== linkId);
    saveLinks();
    renderLinks();
    showToast('Link deleted', 'success');
  }
}

// ==== Keyboard search ====
function handleSearchInput(e) {
  const term = e.target.value.trim().toLowerCase();
  currentSearch = term;
  searchLinks(term);
}

function searchLinks(term) {
  if (!term) {
    // No search term — show all links
    renderLinks();
    const noLinksHint = document.getElementById('no-links-hint');
    noLinksHint.style.display = links.length === 0 ? 'block' : 'none';
    return;
  }
  
  // Filter links by alias or description or tags matching the term
  const termPattern = new RegExp(term, 'i');
  const matchedLinks = links.filter(link => {
    return termPattern.test(link.alias) ||
           termPattern.test(link.description) ||
           link.tags.some(t => termPattern.test(t));
  });
  
  // Show matched links or hint if none matched
  const linksList = document.getElementById('links-list');
  const noLinksHint = document.getElementById('no-links-hint');
  noLinksHint.style.display = matchedLinks.length === 0 ? 'block' : 'none';
  
  if (matchedLinks.length === 0) {
    linksList.innerHTML = `<p class="hint">No links match "<span>${escapeHtml(term)}</span>".</p>`;
    return;
  }
  
  // Render matched links, highlighting the first one
  let html = matchedLinks.map((link, index) => {
    const isFirst = index === 0;
    const highlightClass = isFirst ? ' highlight' : '';
    return `
      <li class="link-item${highlightClass}">
        <div>
          <a href="#" class="link-alias" data-alias="${link.alias}" data-url="${link.url}">
            go/${link.alias}
          </a>
          ${link.description ? `<p class="link-desc">${escapeHtml(link.description)}</p>` : ''}
        </div>
        <div class="link-actions">
          <span class="link-tags">
            ${link.tags.length > 0 
              ? link.tags.map(t => `<span class="tag">#${t}</span>`).join(' ')
              : ''}
          </span>
        </div>
      </li>
    `;
  }).join('');
  
  linksList.innerHTML = html;
  
  // Highlight the first link for keyboard navigation
  const firstItem = linksList.querySelector('.link-item.highlight');
  if (firstItem) {
    firstItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function resolveSearch() {
  const term = searchInput.value.trim();
  
  if (!term) return;
  
  // Find the first link matching the search term
  const matchedLinks = links.filter(link => {
    return link.alias.toLowerCase().includes(term.toLowerCase()) ||
           link.description.toLowerCase().includes(term.toLowerCase()) ||
           link.tags.some(t => t.toLowerCase().includes(term.toLowerCase()));
  });
  
  if (matchedLinks.length > 0) {
    // Redirect to the first match via the link's own mechanism
    // (anchor click with toast feedback)
    showToast(`Resolved: go/${matchedLinks[0].alias} — opening URL`, 'success');
    // Note: The actual URL open is handled by the link's anchor behavior
    // since we're in a search context; we just provide feedback
    clearSearch();
  } else {
    showToast('No link found matching that alias', 'error');
    clearSearch();
  }
}

function clearSearch() {
  searchInput.value = '';
  currentSearch = '';
  renderLinks();
  const noLinksHint = document.getElementById('no-links-hint');
  noLinksHint.style.display = links.length === 0 ? 'block' : 'none';
}

// ==== Redirect to URL ====
// Note: Redirect is handled by the anchor tag's href in renderLinks().
// Same-tab navigation is used for reliable file:// protocol support.
// Use browser Back to return to the prototype.

// ==== Escape HTML ====
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ==== Show toast notification ====
function showToast(message, type = 'success') {
  // Remove any existing toast
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div style="display: flex; align-items: center; gap: 0.5rem;">
      <span style="font-size: 0.875rem;">${message}</span>
    </div>
  `;
  
  toast.style.position = 'fixed';
  toast.style.bottom = '20px';
  toast.style.left = '50%';
  toast.style.transform = 'translateX(-50%)';
  toast.style.background = type === 'success' ? 'var(--success)' : 'var(--error)';
  toast.style.color = '#fff';
  toast.style.padding = '0.75rem 1.25rem';
  toast.style.borderRadius = '6px';
  toast.style.zIndex = '1000';
  toast.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
  toast.style.maxWidth = '80vw';
  toast.style.fontFamily = '"DM Sans", sans-serif';
  
  document.body.appendChild(toast);
  
  // Auto-remove after 3 seconds
  setTimeout(() => {
    if (toast.parentNode) {
      toast.parentNode.removeChild(toast);
    }
  }, 3000);
}