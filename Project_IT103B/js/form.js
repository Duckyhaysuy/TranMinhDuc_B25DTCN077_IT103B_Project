document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('articleForm');
  if (!form) return;

  // Image upload preview handling
  const imageInput = document.getElementById('imageInput');
  const imagePreview = document.getElementById('imagePreview');
  const uploadText = document.getElementById('uploadText');
  let selectedImageData = null;
  if (imageInput) {
    imageInput.addEventListener('change', function (ev) {
      const file = ev.target.files && ev.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function (e) {
        selectedImageData = e.target.result; // base64 data URL
        if (imagePreview) imagePreview.src = selectedImageData;
        if (uploadText) uploadText.textContent = file.name;
      };
      reader.readAsDataURL(file);
    });
  }

  // populate category select from entries (categories)
  const categorySelect = document.getElementById('category');
  function populateCategorySelect(selectEl, selected) {
    if (!selectEl) return;
    let cats = [];
    try { cats = JSON.parse(localStorage.getItem('entries') || '[]'); } catch (e) { cats = []; }
    // clear existing options except the first placeholder
    const placeholder = selectEl.querySelector('option') ? selectEl.querySelector('option').value : '';
    selectEl.innerHTML = '';
    const defaultOpt = document.createElement('option'); defaultOpt.value = ''; defaultOpt.textContent = '-- Select category --';
    selectEl.appendChild(defaultOpt);
    if (Array.isArray(cats) && cats.length) {
      cats.forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.name || c;
        opt.textContent = c.name || c;
        selectEl.appendChild(opt);
      });
    }
    if (selected) selectEl.value = selected;
  }
  populateCategorySelect(categorySelect);

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    // helper to show/remove error messages
    function showError(el, msg) {
      removeError(el);
      const err = document.createElement('div');
      err.className = 'error-msg';
      err.style.color = '#ef4444';
      err.style.fontSize = '13px';
      err.style.marginTop = '6px';
      err.textContent = msg;
      // place after the element (if element is inside a wrapper, append to wrapper)
      if (el.parentNode) el.parentNode.appendChild(err);
    }
    function removeError(el) {
      if (!el || !el.parentNode) return;
      const existing = el.parentNode.querySelector('.error-msg');
      if (existing) existing.remove();
    }

    const titleEl = document.getElementById('title');
    const categoryEl = document.getElementById('category');
    const moodEl = document.getElementById('mood');
    const contentEl = document.getElementById('content');

    // clear previous errors
    [titleEl, categoryEl, moodEl, contentEl].forEach(removeError);

    const title = (titleEl && titleEl.value || '').trim();
    const category = (categoryEl && categoryEl.value || '').trim();
    const mood = (moodEl && moodEl.value || '').trim();
    const content = (contentEl && contentEl.value || '').trim();
    const statusRadios = document.getElementsByName('status');
    let status = 'Public';
    for (const r of statusRadios) { if (r.checked) { status = r.value === 'private' ? 'Private' : 'Public'; break; } }

    let valid = true;
    if (!title) { showError(titleEl, 'Tiêu đề không được để trống'); valid = false; }
    if (!category) { showError(categoryEl, 'Vui lòng chọn chủ đề'); valid = false; }
    if (!mood) { showError(moodEl, 'Vui lòng chọn mood'); valid = false; }
    if (!content) { showError(contentEl, 'Nội dung không được để trống'); valid = false; }
    if (!valid) {
      // focus first invalid
      if (!title) titleEl.focus();
      else if (!category) categoryEl.focus();
      else if (!mood) moodEl.focus();
      else if (!content) contentEl.focus();
      return;
    }

    // use selected image if provided, otherwise generate a placeholder
    let image = selectedImageData;
    if (!image) {
      image = 'https://picsum.photos/600/360?random=' + Math.floor(Math.random()*10000);
    }

    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    const newArticle = {
      id: Date.now(),
      title,
      category,
      mood,
      content,
      image,
      status,
      date: new Date().toISOString().slice(0,10),
      authorEmail: currentUser ? currentUser.email : ''
    };

    // save to 'articles' (used by article_manager) and also to 'entries' for compatibility
    try {
      const raw = localStorage.getItem('articles');
      const arr = raw ? JSON.parse(raw) : [];
      arr.unshift(newArticle);
      localStorage.setItem('articles', JSON.stringify(arr));
    } catch (err) { console.error(err); }

    try {
      const raw2 = localStorage.getItem('entries');
      // if entries is an array of category objects, we shouldn't overwrite it — so only push if it seems to be articles
      if (raw2) {
        const parsed = JSON.parse(raw2);
        if (Array.isArray(parsed) && parsed.length && parsed[0].hasOwnProperty('title')) {
          parsed.unshift(newArticle);
          localStorage.setItem('entries', JSON.stringify(parsed));
        }
      }
    } catch (err) { console.error(err); }

    // redirect based on query param `from` (e.g. after_login) or referrer
    try {
      const params = new URLSearchParams(window.location.search);
      const from = params.get('from');
      if (from === 'after_login') {
        window.location.href = '../pages/after_login.html';
        return;
      }
    } catch (e) {}
    // default: go to article manager
    window.location.href = '../pages/article_manager.html';
  });

  // remove errors on input/change
  [['title','input'], ['category','change'], ['mood','change'], ['content','input']].forEach(([id,ev]) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener(ev, () => {
      const existing = el.parentNode && el.parentNode.querySelector('.error-msg');
      if (existing) existing.remove();
    });
  });
});
