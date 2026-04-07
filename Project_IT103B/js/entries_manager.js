document.addEventListener("DOMContentLoaded", () => {
    const categoryBody = document.getElementById("categoryBody");
    const categoryInput = document.getElementById("categoryInput");
    const addBtn = document.getElementById("addBtn");

    // 1. Lấy dữ liệu ban đầu (Ưu tiên localStorage, nếu không có thì lấy từ data_base)
    let entries = JSON.parse(localStorage.getItem("entries")) || [
        { id: 1, name: "Nhật ký học tập" },
        { id: 2, name: "Nhật ký mục tiêu và kế hoạch" },
        { id: 3, name: "Nhật ký trải nghiệm- học qua đời sống" }
    ];

    // Pagination
    let currentPage = 1;
    const perPage = 5;
    let keyword = '';

    function escapeHtml(str) {
        if (typeof str !== 'string') return str || '';
        return str.replace(/[&<>"]/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[s]));
    }

    // Hàm lưu dữ liệu vào localStorage và vẽ lại bảng
    function saveAndRender() {
        localStorage.setItem("entries", JSON.stringify(entries));
        renderCategories();
    }

    // --- 2. Hàm Hiển thị danh sách ---
    function renderCategories() {
        categoryBody.innerHTML = "";

        const filtered = entries.filter(e => e.name.toLowerCase().includes(keyword.toLowerCase()));
        const total = filtered.length;
        const start = (currentPage - 1) * perPage;
        const pageItems = filtered.slice(start, start + perPage);

        if (pageItems.length === 0) {
            const tr = document.createElement("tr");
            tr.innerHTML = '<td colspan="3" style="padding:12px;color:#6b7280;text-align:center">Không có chủ đề</td>';
            categoryBody.appendChild(tr);
        } else {
            pageItems.forEach((item, idx) => {
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td>${start + idx + 1}</td>
                    <td>${item.name}</td>
                    <td>
                        <button class="edit-btn" onclick="editCategory(${item.id})">
                            <i class="fa-solid fa-pen"></i> Sửa
                        </button>
                        <button class="delete-btn" onclick="deleteCategory(${item.id})" style="background-color: #fca5a5; color: #b91c1c; margin-left: 5px;">
                            <i class="fa-solid fa-trash"></i> Xóa
                        </button>
                    </td>
                `;
                categoryBody.appendChild(tr);
            });
        }

        renderPagination(total);
    }

    // pagination rendering
    function renderPagination(total) {
        const totalPages = Math.ceil(total / perPage) || 1;
        const container = document.getElementById('pagesEntries');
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
            span.onclick = () => { currentPage = i; renderCategories(); };
            container.appendChild(span);
        }
    }

    // wire prev/next
    const prevBtnEntries = document.getElementById('prevBtnEntries');
    const nextBtnEntries = document.getElementById('nextBtnEntries');
    if (prevBtnEntries) prevBtnEntries.addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderCategories(); } });
    if (nextBtnEntries) nextBtnEntries.addEventListener('click', () => { const totalPages = Math.ceil(entries.filter(e => e.name.toLowerCase().includes(keyword.toLowerCase())).length / perPage) || 1; if (currentPage < totalPages) { currentPage++; renderCategories(); } });

    // search input (if available)
    const searchEl = document.getElementById('searchInput');
    if (searchEl) {
        searchEl.addEventListener('input', (e) => { keyword = e.target.value || ''; currentPage = 1; renderCategories(); });
    }

    // --- 3. Hàm Thêm chủ đề ---
    addBtn.addEventListener("click", () => {
        const name = categoryInput.value.trim();
        if (name === "") {
            showNotification("Vui lòng nhập tên chủ đề!", 'error');
            return;
        }

        const newEntry = {
            id: Date.now(), // Tạo ID duy nhất bằng timestamp
            name: name
        };

        entries.push(newEntry);
        categoryInput.value = ""; // Xóa input sau khi thêm
        saveAndRender();
    });

    // --- 4. Hàm Chỉnh sửa chủ đề ---
    let currentEditId = null;
    const editModal = document.getElementById('editModal');
    const editNameInput = document.getElementById('editNameInput');
    const editSaveBtn = document.getElementById('editSaveBtn');
    const editCancelBtn = document.getElementById('editCancelBtn');

    window.editCategory = (id) => {
        const entry = entries.find(item => item.id === id);
        if (!entry) return;
        currentEditId = id;
        editNameInput.value = entry.name;
        editModal.setAttribute('aria-hidden', 'false');
        editNameInput.focus();
    };

    editSaveBtn.addEventListener('click', () => {
        const v = editNameInput.value.trim();
        if (!v) {
            showNotification('Tên chủ đề không được để trống', 'error');
            return;
        }
        const entry = entries.find(item => item.id === currentEditId);
        if (entry) {
            const oldName = entry.name;
            if (oldName !== v) {
                entry.name = v;

                // also update articles that used the old category name
                try {
                    const raw = localStorage.getItem('articles');
                    if (raw) {
                        const arts = JSON.parse(raw);
                        if (Array.isArray(arts)) {
                            let changed = false;
                            arts.forEach(a => {
                                if (a && a.category === oldName) { a.category = v; changed = true; }
                            });
                            if (changed) localStorage.setItem('articles', JSON.stringify(arts));
                        }
                    }
                } catch (e) { console.error(e); }
            }
        }
        currentEditId = null;
        editModal.setAttribute('aria-hidden', 'true');
        saveAndRender();
    });

    editCancelBtn.addEventListener('click', () => {
        currentEditId = null;
        editModal.setAttribute('aria-hidden', 'true');
    });

    // --- 5. Hàm Xóa chủ đề ---
    let pendingDeleteId = null;
    const deleteModal = document.getElementById('deleteModal');
    const deleteConfirmBtn = document.getElementById('deleteConfirmBtn');
    const deleteCancelBtn = document.getElementById('deleteCancelBtn');

    window.deleteCategory = (id) => {
        pendingDeleteId = id;
        // find entry name
        const entry = entries.find(item => item.id === id);
        const name = entry ? entry.name : '';
        // count articles with same category
        let arts = [];
        try { arts = JSON.parse(localStorage.getItem('articles') || '[]'); } catch (e) { arts = []; }
        const count = (Array.isArray(arts) ? arts.filter(a => String(a.category || '').toLowerCase() === String(name || '').toLowerCase()).length : 0);
        const body = deleteModal.querySelector('.modal-body');
        if (body) {
            if (count > 0) {
                body.innerHTML = `<p>Có <strong>${count}</strong> bài viết thuộc chủ đề "${escapeHtml(name)}". Xóa chủ đề sẽ không xóa các bài viết; bạn vẫn muốn tiếp tục?</p>`;
            } else {
                body.innerHTML = `<p>Chủ đề "${escapeHtml(name)}" không có bài viết nào. Bạn có chắc chắn muốn xóa?</p>`;
            }
        }
        deleteModal.setAttribute('aria-hidden', 'false');
    };

    deleteConfirmBtn.addEventListener('click', () => {
        if (pendingDeleteId !== null) {
            entries = entries.filter(item => item.id !== pendingDeleteId);
            pendingDeleteId = null;
            deleteModal.setAttribute('aria-hidden', 'true');
            saveAndRender();
        }
    });

    deleteCancelBtn.addEventListener('click', () => {
        pendingDeleteId = null;
        deleteModal.setAttribute('aria-hidden', 'true');
    });

    // Close modals when clicking backdrop or pressing Escape
    document.getElementById('editBackdrop').addEventListener('click', () => editModal.setAttribute('aria-hidden', 'true'));
    document.getElementById('deleteBackdrop').addEventListener('click', () => deleteModal.setAttribute('aria-hidden', 'true'));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            editModal.setAttribute('aria-hidden', 'true');
            deleteModal.setAttribute('aria-hidden', 'true');
        }
    });

    // Chạy hiển thị lần đầu
    renderCategories();
    // render articles saved from form
    function renderArticles() {
        const articlesBody = document.getElementById('entriesArticlesBody');
        if (!articlesBody) return;
        let arts = [];
        try { arts = JSON.parse(localStorage.getItem('articles') || '[]'); } catch (e) { arts = []; }
        articlesBody.innerHTML = '';
        if (!arts || arts.length === 0) {
            const tr = document.createElement('tr');
            tr.innerHTML = '<td colspan="5" style="padding:12px;color:#6b7280;text-align:center">Không có bài viết nào</td>';
            articlesBody.appendChild(tr);
            return;
        }

        arts.forEach(a => {
            const tr = document.createElement('tr');
            const contentShort = (a.content || '').length > 80 ? (a.content || '').slice(0,80) + '…' : (a.content || '');
            const statusClass = (a.status || '').toLowerCase() === 'public' ? 'status-active' : 'status-blocked';
            // normalize image path so pages in subfolders resolve correctly
            let imgSrc = String(a.image || '');
            if (imgSrc.startsWith('./')) imgSrc = imgSrc.replace(/^\.\//, '/');
            if (!imgSrc) imgSrc = 'https://picsum.photos/120/72';
            tr.innerHTML = `
                <td><img src="${imgSrc}" style="width:120px;height:72px;object-fit:cover;border-radius:6px"></td>
                <td>${(a.title||'')}</td>
                <td>${(a.category||'')}</td>
                <td>${escapeHtml(contentShort)}</td>
                <td><span class="${statusClass}">${a.status||''}</span></td>
            `;
            articlesBody.appendChild(tr);
        });
    }

    renderArticles();
});