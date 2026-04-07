document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const tableBody = document.querySelector('.article-table tbody');
  const addBtn = document.getElementById('addArticleBtn');

  // Modal helper (create once)
  function createModal() {
    const modal = document.createElement('div');
    modal.className = 'am-modal';
    modal.style.display = 'none';
    modal.innerHTML = `
      <div class="am-backdrop"></div>
      <div class="am-content">
        <h3 class="am-title"></h3>
        <div class="am-body"></div>
        <div class="am-actions"></div>
      </div>
    `;
    document.body.appendChild(modal);
    return modal;
  }

  const modal = createModal();

  function showModal({ title = '', body = '', actions = [] }) {
    modal.querySelector('.am-title').textContent = title;
    const bodyEl = modal.querySelector('.am-body');
    bodyEl.innerHTML = '';
    if (typeof body === 'string') bodyEl.innerHTML = body;
    else bodyEl.appendChild(body);

    const actionsEl = modal.querySelector('.am-actions');
    actionsEl.innerHTML = '';
    actions.forEach(a => {
      const btn = document.createElement('button');
      btn.textContent = a.label;
      btn.className = a.className || '';
      btn.addEventListener('click', () => {
        a.onClick && a.onClick();
      });
      actionsEl.appendChild(btn);
    });

    modal.style.display = 'block';
    modal.querySelector('.am-backdrop').addEventListener('click', hideModal);
  }

  function hideModal() {
    modal.style.display = 'none';
  }

  // Data store
  let articles = JSON.parse(localStorage.getItem('articles') || 'null') || [
    { id: 1, title: 'Học nấu cá sốt cà chua', category: 'Nấu ăn', content: 'tôi đã học được cách nấu ăn...', image: 'https://picsum.photos/300/200?random=1', status: 'Public' },
    { id: 2, title: 'Bí kíp viết CV ngành IT', category: 'IT', content: 'Chia sẻ cách viết CV ấn tượng...', image: 'https://picsum.photos/300/200?random=2', status: 'Private' }
  ];

  // pagination
  let currentPage = 1;
  const perPage = 1;

  // Category translation map (English -> Vietnamese)
  const CATEGORY_MAP = {
    'Daily Journal': 'Nhật ký học tập',
    'Work & Career': 'Nhật ký trải nghiệm-học qua đời sông',
    'Personal Thoughts': 'Suy nghĩ cá nhân',
    'Emotions & Feelings': 'Cảm xúc & Tâm trạng'
  };

  function save() {
    localStorage.setItem('articles', JSON.stringify(articles));
  }

  // Render (with pagination)
  function render() {
    tableBody.innerHTML = '';

    const total = articles.length;
    const start = (currentPage - 1) * perPage;
    const pageItems = articles.slice(start, start + perPage);

    if (pageItems.length === 0) {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td colspan="7" style="padding:12px;color:#6b7280;text-align:center">Không có bài viết nào</td>';
      tableBody.appendChild(tr);
    } else {
      pageItems.forEach(a => {
        const tr = document.createElement('tr');
        // normalize image path from stored article so pages in subfolders resolve correctly
        let imgSrc = String(a.image || '');
        if (imgSrc.startsWith('./')) imgSrc = imgSrc.replace(/^\.\//, '/');
        if (!imgSrc) imgSrc = 'https://picsum.photos/300/200';

        tr.innerHTML = `
          <td><img src="${imgSrc}" alt="" style="width:120px;height:72px;object-fit:cover;border-radius:6px"></td>
          <td>${escapeHtml(a.title)}</td>
          <td>${escapeHtml(CATEGORY_MAP[a.category] || a.category || '')}</td>
          <td>${escapeHtml(a.content)}</td>
          <td><span class="status ${a.status.toLowerCase() === 'public' ? 'public' : 'private'}">${a.status}</span></td>
          <td>
            <select class="status-select">
              <option ${a.status === 'Public' ? 'selected' : ''}>Public</option>
              <option ${a.status === 'Private' ? 'selected' : ''}>Private</option>
            </select>
          </td>
          <td>
            <button class="am-edit" data-id="${a.id}">Sửa</button>
            <button class="am-delete" data-id="${a.id}">Xóa</button>
          </td>
        `;

        tableBody.appendChild(tr);
      });
    }

    // attach handlers
    tableBody.querySelectorAll('.status-select').forEach(sel => {
      sel.addEventListener('change', (e) => {
        const row = e.target.closest('tr');
        const id = getRowId(row);
        const art = articles.find(x => x.id === id);
        if (!art) return;
        art.status = e.target.value;
        save();
        render();
      });
    });

    tableBody.querySelectorAll('.am-edit').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = Number(e.currentTarget.getAttribute('data-id'));
        window.location.href = `update_form.html?id=${id}`;
      });
    });

    tableBody.querySelectorAll('.am-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = Number(e.currentTarget.getAttribute('data-id'));
        openDeleteModal(id);
      });
    });

    renderPagination(total);
  }

  // pagination render
  function renderPagination(total) {
    const totalPages = Math.ceil(total / perPage) || 1;
    const container = document.getElementById('pagesArticles');
    if (!container) return;
    container.innerHTML = '';

    for (let i = 1; i <= totalPages; i++) {
      const span = document.createElement('span');
      span.textContent = i;
      span.className = 'page';
      if (i === currentPage) {
        span.style.background = '#f5f3ff';
        span.style.color = '#7c3aed';
        span.style.padding = '6px 8px';
        span.style.borderRadius = '6px';
      }
      span.style.cursor = 'pointer';
      span.onclick = () => { currentPage = i; render(); };
      container.appendChild(span);
    }
  }

  // prev/next handlers
  const prevBtnArticles = document.getElementById('prevBtnArticles');
  const nextBtnArticles = document.getElementById('nextBtnArticles');
  if (prevBtnArticles) prevBtnArticles.addEventListener('click', () => { if (currentPage > 1) { currentPage--; render(); } });
  if (nextBtnArticles) nextBtnArticles.addEventListener('click', () => { const totalPages = Math.ceil(articles.length / perPage) || 1; if (currentPage < totalPages) { currentPage++; render(); } });

  function getRowId(row) {
    // find image src and match with articles by src or use dataset if present
    const idAttr = row.querySelector('.am-edit');
    return idAttr ? Number(idAttr.getAttribute('data-id')) : null;
  }

  // Utilities
  function escapeHtml(str) {
    if (typeof str !== 'string') return str || '';
    return str.replace(/[&<>\"]/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[s]));
  }

  // Add/Edit flows
  function openEditModal(id) {
    const art = articles.find(x => x.id === id);
    openArticleForm(art, (data) => {
      // save edits
      Object.assign(art, data);
      save();
      hideModal();
      render();
    });
  }

  function openAddModal() {
    openArticleForm(null, (data) => {
      const newArticle = Object.assign({ id: Date.now() }, data);
      articles.unshift(newArticle);
      save();
      hideModal();
      render();
    });
  }

  function openArticleForm(article, onSave) {
    const form = document.createElement('div');
    form.innerHTML = `
      <div class="am-form-row"><label>Title</label><input id="am_title" type="text"></div>
      <div class="am-form-row"><label>Category</label><input id="am_category" type="text"></div>
      <div class="am-form-row"><label>Image URL</label><input id="am_image" type="text" placeholder="https://..."></div>
      <div class="am-form-row"><label>Content</label><textarea id="am_content" rows="4"></textarea></div>
      <div class="am-form-row"><label>Status</label>
        <select id="am_status"><option>Public</option><option>Private</option></select>
      </div>
    `;

    // populate if edit
    if (article) {
      form.querySelector('#am_title').value = article.title;
      form.querySelector('#am_category').value = article.category;
      form.querySelector('#am_image').value = article.image;
      form.querySelector('#am_content').value = article.content;
      form.querySelector('#am_status').value = article.status;
    }

    showModal({
      title: article ? 'Chỉnh sửa bài viết' : 'Thêm bài viết mới',
      body: form,
      actions: [
        { label: 'Lưu', className: 'am-btn-save', onClick() {
            const data = {
              title: form.querySelector('#am_title').value.trim(),
              category: form.querySelector('#am_category').value.trim(),
              image: form.querySelector('#am_image').value.trim() || 'https://picsum.photos/300/200',
              content: form.querySelector('#am_content').value.trim(),
              status: form.querySelector('#am_status').value
            };
            if (!data.title) { alert('Title is required'); return; }
            onSave && onSave(data);
          } },
        { label: 'Hủy', className: 'am-btn-cancel', onClick() { hideModal(); } }
      ]
    });
  }

  // Delete
  function openDeleteModal(id) {
    showModal({
      title: 'Xác nhận xóa',
      body: '<p>Bạn có chắc muốn xóa bài viết này không?</p>',
      actions: [
        { label: 'Xóa', className: 'am-btn-delete', onClick() {
            articles = articles.filter(x => x.id !== id);
            save(); hideModal(); render();
          } },
        { label: 'Hủy', onClick() { hideModal(); } }
      ]
    });
  }

  // wire add — redirect to separate form page instead of opening modal
  addBtn.addEventListener('click', () => { window.location.href = 'form.html'; });

  // initial render
  render();

});

/* Minimal styles injected for modal/buttons so JS works without CSS changes */
(function injectStyles(){
  const css = `
  .am-modal{position:fixed;inset:0;display:none;z-index:999}
  .am-backdrop{position:absolute;inset:0;background:rgba(0,0,0,0.45)}
  .am-content{position:relative;max-width:760px;margin:6% auto;background:#fff;border-radius:10px;padding:18px;box-shadow:0 10px 30px rgba(0,0,0,0.2)}
  .am-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}
  .am-actions button{padding:8px 12px;border-radius:8px;border:none;cursor:pointer}
  .am-btn-save{background:#2563eb;color:#fff}
  .am-btn-delete{background:#ef4444;color:#fff}
  .am-btn-cancel{background:#f3f4f6}
  .am-form-row{margin-bottom:10px}
  .am-form-row label{display:block;margin-bottom:6px;font-weight:600}
  .am-form-row input,.am-form-row textarea,.am-form-row select{width:100%;padding:8px;border:1px solid #e6eefc;border-radius:8px}
  .status.public{color:#10b981;font-weight:700}
  .status.private{color:#ef4444;font-weight:700}
  .article-table img{border-radius:6px}
  .article-table button{margin-right:6px;padding:6px 10px;border-radius:6px;border:none;cursor:pointer}
  .article-table .am-edit{background:#44EF55;color:#fff}
  .article-table .am-delete{background:#EF4444;color:#fff}
  `;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
})();
