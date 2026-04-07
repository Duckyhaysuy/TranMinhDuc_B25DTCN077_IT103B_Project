import { getArticles, getUsers, setUsers } from './data_base.js';

document.addEventListener("DOMContentLoaded", () => {
    const authButtons = document.getElementById("authButtons");
    const currentUser = JSON.parse(localStorage.getItem("currentUser") || 'null');

    const logoEl = document.querySelector('.logo');
    if (logoEl) {
        logoEl.style.cursor = 'pointer';
        logoEl.addEventListener('click', (e) => {
            e.preventDefault();
            if (currentUser) {
                window.location.href = './pages/after_login.html';
            } else {
                window.location.href = './index.html';
            }
        });
    }

    const blogList = document.getElementById('blogList');
    const allBlogLink = document.querySelector('.categories a.active-1');
    const myPostsLink = document.querySelector('.categories a.active-2');

    // Category translation map (English -> Vietnamese)
    const CATEGORY_MAP = {
        'Daily Journal': 'Nhật ký học tập',
        'Work & Career': 'Nhật ký trải nghiệm-học qua đời sông',
        'Personal Thoughts': 'Suy nghĩ cá nhân',
        'Emotions & Feelings': 'Cảm xúc & Tâm trạng'
    };

    if (currentUser && authButtons) {
        const avatarSrc = `https://i.pravatar.cc/40?u=${encodeURIComponent(currentUser.email || '')}`;
        authButtons.innerHTML = `
            <div class="user-profile" id="userProfile">
                <img src="${avatarSrc}" alt="User Avatar" id="headerAvatar">
                <span class="avatar-dot" aria-hidden="true"></span>
                <div class="dropdown">
                    <div class="dropdown-content" id="headerDropdown">
                        <div class="user-info">
                            <strong>${currentUser.firstname || ''}</strong><br>
                            <small>${currentUser.email || ''}</small>
                        </div>
                        <a href="#" id="viewProfile">View profile</a>
                        <a href="#" id="updatePicture">Update profile picture</a>
                        <a href="#" id="changePassword">Change password</a>
                        <a href="#" id="headerLogout">Log out</a>
                    </div>
                </div>
            </div>
        `;

        const userProfileEl = document.getElementById('userProfile');
        const dropdownEl = document.getElementById('headerDropdown');

        if (userProfileEl && dropdownEl) {
            userProfileEl.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdownEl.classList.toggle('show');
            });

            window.addEventListener('click', (e) => {
                if (!userProfileEl.contains(e.target)) {
                    dropdownEl.classList.remove('show');
                }
            });
        }

        const headerLogout = document.getElementById('headerLogout');
        if (headerLogout) headerLogout.addEventListener('click', (e) => {
            e.preventDefault();
            renderLogoutConfirm();
        });

        const viewProfileBtn = document.getElementById('viewProfile');
        if (viewProfileBtn) viewProfileBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (window.renderViewProfile) window.renderViewProfile(); else renderViewProfile();
            if (dropdownEl) dropdownEl.classList.remove('show');
        });

        const updatePictureBtn = document.getElementById('updatePicture');
        if (updatePictureBtn) updatePictureBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (window.renderUpdatePicture) { window.renderUpdatePicture(); } else { renderUpdatePicture(); }
            if (dropdownEl) dropdownEl.classList.remove('show');
        });

        const changePasswordBtn = document.getElementById('changePassword');
        if (changePasswordBtn) changePasswordBtn.addEventListener('click', (e) => {
            e.preventDefault();
            if (window.renderChangePassword) window.renderChangePassword(); else renderChangePassword();
            if (dropdownEl) dropdownEl.classList.remove('show');
        });
    }

    function safeNotify(msg, type) {
        if (typeof showNotification === 'function') {
            showNotification(msg, type);
        } else {
            alert(msg);
        }
    }

    function escapeHtml(str) {
        if (typeof str !== 'string') return str || '';
        return str.replace(/[&<>\"]/g, s => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;'
        }[s]));
    }

    function imgFor(a, fallbackIndex) {
        // return a path safe for file:// and relative serving
        if (!a) return `./assets/images/index${fallbackIndex}.jpg`;
        let src = String(a.image || '').trim();
        if (!src) return `./assets/images/index${fallbackIndex}.jpg`;
        // allow data:, blob:, and http(s) URLs as-is
        if (src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('http')) return src;
        // if normalized to root (/assets/...) convert to relative
        if (src.startsWith('/')) src = '.' + src;
        // ensure relative paths start with ./ for consistency
        if (!src.startsWith('./')) src = './' + src;
        return src;
    }

    function renderList(list) {
        if (!blogList) return;
        blogList.innerHTML = '';

        if (!list || list.length === 0) {
            blogList.innerHTML = '<div style="padding:20px;color:#6b7280;text-align:center">Không có bài viết</div>';
            return;
        }

        const showEdit = window.location.href.includes('after_login.html');
        list.forEach((a, idx) => {
            const card = document.createElement('div');
            card.className = 'blog-card';
            card.dataset.id = (a.id !== undefined ? a.id : idx);
            const imgSrc = imgFor(a, idx);

            const detailHref = './pages/detail_blog.html?id=' + encodeURIComponent(a.id || idx);
            card.innerHTML = `
                <a href="${detailHref}"><img src="${imgSrc}" onerror="this.onerror=null;this.src='https://picsum.photos/400/240?random=${a.id || idx}'"></a>
                <div class="blog-content">
                    <p>Date : ${a.date || ''}</p>
                    <div class="date"><h3><a href="${detailHref}" class="post-link">${escapeHtml(a.title || '')}</a></h3></div>
                    <p class="op">${escapeHtml((a.content || '').slice(0,180))}${(a.content || '').length > 180 ? '…' : ''}</p>
                    <div class="name-content">
                        <button class="name-blog-1">${escapeHtml(a.category || '')}</button>
                        ${showEdit ? `<button class="edit">Edit your post</button>` : ''}
                    </div>
                </div>
            `;
            blogList.appendChild(card);
        });
    }

    // Pagination state for the blog list
    let lastRenderedList = [];
    let currentPage = 1;
    const PAGE_SIZE = 3; // show 3 posts per page for logged-in users

    function renderPagination(totalItems, page, pageSize) {
        let paginationEl = document.querySelector('.pagination');
        if (!paginationEl) {
            paginationEl = document.createElement('div');
            paginationEl.className = 'pagination';
            document.querySelector('.section').appendChild(paginationEl);
        }

        const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
        paginationEl.dataset.totalPages = totalPages;
        paginationEl.dataset.currentPage = page;

        const prev = `<a href="#" class="prev">← Previous</a>`;
        const next = `<a href="#" class="next">Next →</a>`;
        let pagesHtml = '<div class="page-numbers">';
        for (let i = 1; i <= totalPages; i++) {
            pagesHtml += `<span class="page-num ${i === page ? 'active' : ''}" data-page="${i}">${i}</span>`;
        }
        pagesHtml += '</div>';

        paginationEl.innerHTML = prev + pagesHtml + next;
    }

    // handle pagination clicks (delegation)
    document.addEventListener('click', function (e) {
        const pag = e.target.closest('.pagination');
        if (!pag) return;
        e.preventDefault();
        const totalPages = Number(pag.dataset.totalPages || 1);
        const cur = Number(pag.dataset.currentPage || 1);
        const span = e.target.closest('.page-num');
        if (span) {
            const p = Number(span.dataset.page || 1);
            if (!isNaN(p)) renderListPaged(lastRenderedList, p);
            return;
        }
        if (e.target.closest('.prev')) {
            renderListPaged(lastRenderedList, Math.max(1, cur - 1));
            return;
        }
        if (e.target.closest('.next')) {
            renderListPaged(lastRenderedList, Math.min(totalPages, cur + 1));
            return;
        }
    });

    function renderListPaged(list, page) {
        if (!Array.isArray(list)) list = [];
        lastRenderedList = list;
        const pageSize = PAGE_SIZE;
        const total = list.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        if (!page || page < 1) page = 1;
        if (page > totalPages) page = totalPages;
        currentPage = page;
        const start = (page - 1) * pageSize;
        const pageItems = list.slice(start, start + pageSize);
        renderList(pageItems);
        renderPagination(total, page, pageSize);
    }

    function loadAll() {
        const articles = getArticles() || [];
        // If user is logged in, paginate all posts (3 per page), otherwise render all
        lastRenderedList = articles;
        if (currentUser) renderListPaged(articles, 1); else renderList(articles);
    }

    function loadMyPosts() {
        const articles = getArticles() || [];
        if (!currentUser) {
            renderList([]);
            return 0;
        }

        const mine = articles.filter(a =>
            String(a.authorEmail || '').toLowerCase() === String(currentUser.email || '').toLowerCase()
        );
        // for user's own posts, paginate as well (show 3 per page)
        lastRenderedList = mine;
        renderListPaged(mine, 1);
        return (mine && mine.length) ? mine.length : 0;
    }

    function doLogout() {
        try {
            localStorage.removeItem('currentUser');
        } catch (e) {}
        window.location.reload();
    }

    function renderLogoutConfirm() {
        let modal = document.getElementById('logoutConfirmModal');

        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'logoutConfirmModal';

            modal.innerHTML = `
                <div style="position:fixed;inset:0;background:rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;">
                    <div style="background:#fff;padding:20px;border-radius:10px;">
                        <p>Bạn có chắc muốn đăng xuất?</p>
                        <button id="logoutConfirmBtn">Đăng xuất</button>
                        <button id="logoutCancelBtn">Hủy</button>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);

            document.getElementById('logoutCancelBtn').onclick = () => modal.remove();
            document.getElementById('logoutConfirmBtn').onclick = () => {
                modal.remove();
                doLogout();
            };
        }
    }

    // --- profile panel helpers (shared with after_login) ---
    function ensurePanel() {
        let panel = document.getElementById('profilePanel');
        if (!panel) {
            panel = document.createElement('div'); panel.id = 'profilePanel';
            panel.style.position = 'fixed'; panel.style.right = '0'; panel.style.top = '0'; panel.style.height = '100%'; panel.style.width = '0'; panel.style.overflow = 'hidden'; panel.style.transition = 'width 220ms ease'; panel.style.zIndex = 9999;
            panel.innerHTML = `<div class="panel-inner" style="width:420px;height:100%;background:#fff;box-shadow:-20px 0 40px rgba(2,6,23,0.12);"><button id="profilePanelClose" style="border:none;background:transparent;font-size:28px;padding:12px;cursor:pointer;">×</button><div id="profilePanelContent" style="padding:16px;overflow:auto;height:calc(100% - 56px);"></div></div>`;
            document.body.appendChild(panel);
            document.getElementById('profilePanelClose').addEventListener('click', closePanel);
        }
        return panel;
    }

    function openPanel() { const p = ensurePanel(); p.style.width = '420px'; }
    function closePanel() { const p = document.getElementById('profilePanel'); if (p) { p.style.width = '0'; const c = document.getElementById('profilePanelContent'); if (c) c.innerHTML = ''; } }

    function getCurrentUser() { return JSON.parse(localStorage.getItem('currentUser') || 'null'); }

    function renderViewProfile() {
        const u = getCurrentUser() || {};
        ensurePanel();
        const content = document.getElementById('profilePanelContent');
        content.innerHTML = `
            <h3>Profile</h3>
            <div style="display:flex;gap:12px;align-items:center;margin-top:12px;">
                <img id="panelAvatar" src="${u.avatar || ('https://i.pravatar.cc/64?u=' + encodeURIComponent(u.email||''))}" style="width:72px;height:72px;border-radius:50%;object-fit:cover">
                <div>
                    <strong id="panelName">${(u.firstname||'') + (u.lastname ? ' ' + u.lastname : '')}</strong>
                    <div style="color:#6b7280;font-size:13px">${u.email || ''}</div>
                </div>
            </div>
            <div style="margin-top:16px;">
                <button id="editProfileBtn" style="padding:8px 12px;background:#2563eb;color:#fff;border:none;border-radius:8px;">Edit profile</button>
                <button id="closePanelBtn" style="padding:8px 12px;background:#f3f4f6;border:none;border-radius:8px;margin-left:8px;">Close</button>
            </div>
        `;
        document.getElementById('closePanelBtn').addEventListener('click', closePanel);
        document.getElementById('editProfileBtn').addEventListener('click', renderEditProfile);
        openPanel();
    }

    function renderEditProfile() {
        const u = getCurrentUser() || {};
        const content = document.getElementById('profilePanelContent');
        content.innerHTML = `
            <h3>Edit profile</h3>
            <div style="margin-top:12px"><label>Name</label><input id="editName" value="${((u.firstname||'') + (u.lastname ? ' ' + u.lastname : ''))}" style="width:100%;padding:8px;margin-top:6px"></div>
            <div style="margin-top:12px"><label>Email</label><input id="editEmail" value="${u.email||''}" style="width:100%;padding:8px;margin-top:6px"></div>
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">
                <button id="saveProfileBtn" style="padding:8px 12px;background:#2563eb;color:#fff;border:none;border-radius:8px">Save</button>
                <button id="cancelEditBtn" style="padding:8px 12px;background:#f3f4f6;border:none;border-radius:8px">Cancel</button>
            </div>
        `;
        document.getElementById('cancelEditBtn').addEventListener('click', renderViewProfile);
        document.getElementById('saveProfileBtn').addEventListener('click', function () {
            const name = document.getElementById('editName').value.trim();
            const email = document.getElementById('editEmail').value.trim().toLowerCase();
            const parts = name.split(' ');
            const firstname = parts.shift() || '';
            const lastname = parts.join(' ');
            const cur = getCurrentUser() || {};
            cur.firstname = firstname; cur.lastname = lastname; cur.email = email || cur.email;
            localStorage.setItem('currentUser', JSON.stringify(cur));
            try {
                const users = getUsers() || [];
                const idx = users.findIndex(x => String(x.email||'').toLowerCase() === String(cur.email||'').toLowerCase() || x.id === cur.id);
                if (idx !== -1) {
                    users[idx].firstname = firstname; users[idx].lastname = lastname; users[idx].email = email || users[idx].email;
                    setUsers(users);
                }
            } catch (e) {}
            showNotification && showNotification('Profile saved.', 'success');
            renderViewProfile();
        });
    }

    function renderUpdatePicture() {
        const u = getCurrentUser() || {};
        const content = document.getElementById('profilePanelContent');
        content.innerHTML = `
            <h3>Update profile picture</h3>
            <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px;">
                <img id="previewAvatar" src="${u.avatar || ('https://i.pravatar.cc/64?u=' + encodeURIComponent(u.email||''))}" style="width:96px;height:96px;border-radius:50%">
                <input type="file" id="avatarFile" accept="image/*">
                <div style="display:flex;gap:8px;justify-content:flex-end;"><button id="saveAvatarBtn" style="padding:8px 12px;background:#2563eb;color:#fff;border:none;border-radius:8px">Save</button><button id="cancelAvatarBtn" style="padding:8px 12px;background:#f3f4f6;border:none;border-radius:8px">Cancel</button></div>
            </div>
        `;
        const fileInput = document.getElementById('avatarFile');
        const preview = document.getElementById('previewAvatar');
        let selectedDataUrl = null;
        fileInput.addEventListener('change', function (e) {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            const reader = new FileReader();
            reader.onload = function (ev) { preview.src = ev.target.result; selectedDataUrl = ev.target.result; };
            reader.readAsDataURL(f);
        });
        document.getElementById('cancelAvatarBtn').addEventListener('click', closePanel);
        document.getElementById('saveAvatarBtn').addEventListener('click', function () {
            if (!selectedDataUrl) { showNotification ? showNotification('Please choose an image first.', 'error') : alert('Please choose an image.'); return; }
            const cur = getCurrentUser() || {};
            cur.avatar = selectedDataUrl;
            localStorage.setItem('currentUser', JSON.stringify(cur));
            try {
                const users = getUsers() || [];
                const idx = users.findIndex(x => String(x.email||'').toLowerCase() === String(cur.email||'').toLowerCase() || x.id === cur.id);
                if (idx !== -1) { users[idx].avatar = selectedDataUrl; setUsers(users); }
            } catch (e) {}
            const headerImg = document.getElementById('headerAvatar'); if (headerImg) headerImg.src = selectedDataUrl;
            showNotification && showNotification('Profile picture updated.', 'success');
            closePanel();
        });
        openPanel();
    }

    function renderChangePassword() {
        const content = document.getElementById('profilePanelContent');
        content.innerHTML = `
            <h3>Change password</h3>
            <div style="margin-top:12px"><label>Current password</label><input id="currentPass" type="password" style="width:100%;padding:8px;margin-top:6px"></div>
            <div style="margin-top:12px"><label>New password</label><input id="newPass" type="password" style="width:100%;padding:8px;margin-top:6px"></div>
            <div style="margin-top:12px"><label>Confirm new password</label><input id="confirmPass" type="password" style="width:100%;padding:8px;margin-top:6px"></div>
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button id="changePassBtn" style="padding:8px 12px;background:#2563eb;color:#fff;border:none;border-radius:8px">Change</button><button id="cancelPassBtn" style="padding:8px 12px;background:#f3f4f6;border:none;border-radius:8px">Cancel</button></div>
        `;
        document.getElementById('cancelPassBtn').addEventListener('click', closePanel);
        document.getElementById('changePassBtn').addEventListener('click', function () {
            const curp = document.getElementById('currentPass').value || '';
            const np = document.getElementById('newPass').value || '';
            const cp = document.getElementById('confirmPass').value || '';
            if (!np || np.length < 6) { showNotification ? showNotification('New password must be at least 6 characters', 'error') : alert('New password must be at least 6 characters'); return; }
            if (np !== cp) { showNotification ? showNotification('New password and confirmation do not match', 'error') : alert('Password mismatch'); return; }
            try {
                const cur = getCurrentUser() || {};
                const users = getUsers() || [];
                const idx = users.findIndex(u => String(u.email||'').toLowerCase() === String(cur.email||'').toLowerCase() || u.id === cur.id);
                if (idx === -1) { showNotification ? showNotification('User not found', 'error') : alert('User not found'); return; }
                if (String(users[idx].password || '') !== String(curp)) { showNotification ? showNotification('Current password is incorrect', 'error') : alert('Current password is incorrect'); return; }
                users[idx].password = np;
                setUsers(users);
                showNotification && showNotification('Password changed successfully.', 'success');
                closePanel();
            } catch (e) { showNotification ? showNotification('Error updating password', 'error') : alert('Error updating password'); }
        });
    }

    // wire dropdown links if present
    const headerDropdownLinks = document.querySelectorAll('.dropdown-content a');
    if (headerDropdownLinks && headerDropdownLinks.length) {
        if (headerDropdownLinks[0]) headerDropdownLinks[0].addEventListener('click', (e) => { e.preventDefault(); renderViewProfile(); if (typeof dropdownEl !== 'undefined' && dropdownEl) dropdownEl.classList.remove('show'); });
        if (headerDropdownLinks[1]) headerDropdownLinks[1].addEventListener('click', (e) => { e.preventDefault(); renderUpdatePicture(); if (typeof dropdownEl !== 'undefined' && dropdownEl) dropdownEl.classList.remove('show'); });
        if (headerDropdownLinks[2]) headerDropdownLinks[2].addEventListener('click', (e) => { e.preventDefault(); renderChangePassword(); if (typeof dropdownEl !== 'undefined' && dropdownEl) dropdownEl.classList.remove('show'); });
    }

    // If user just logged in, show their posts first (login.js sets this flag)
    const showMineAfterLogin = localStorage.getItem('showMyPostsAfterLogin');
    if (currentUser && showMineAfterLogin === '1') {
        try { localStorage.removeItem('showMyPostsAfterLogin'); } catch (e) {}
        renderRecent();
        const count = loadMyPosts();
        if (!count) {
            // new user has no posts — show all posts instead
            loadAll();
        }
    } else {
        renderRecent();
        loadAll();
    }

    if (blogList) {
        blogList.addEventListener('click', function (e) {
            const btn = e.target.closest('.edit');
            if (!btn) return;

            const card = btn.closest('.blog-card');
            const aid = card && (card.dataset.id ?? '');

            if (aid !== '') {
                window.location.href = './pages/update_form.html?id=' + encodeURIComponent(aid);
            } else {
                window.location.href = './pages/form.html';
            }
        });
    }

    function renderRecent() {
        const recentContainer = document.querySelector('.recent-grid');
        if (!recentContainer) return;

        const articles = getArticles() || [];
        if (!articles || articles.length === 0) {
            recentContainer.innerHTML = '<div style="padding:20px;color:#6b7280;text-align:center">No recent posts</div>';
            return;
        }

        const sorted = articles.slice().sort((a, b) => {
            const da = a.date ? new Date(a.date).getTime() : (a.id || 0);
            const db = b.date ? new Date(b.date).getTime() : (b.id || 0);
            return db - da;
        });

        const first = sorted[0] || null;
        const second = sorted[1] || null;
        const third = sorted[2] || null;

        // reuse top-level imgFor helper for recent images

        recentContainer.innerHTML = `
            <div class="recent-large">
                <div class="post-card large" data-id="${first ? first.id : ''}">
                    <a href="./pages/detail_blog.html?id=${first ? encodeURIComponent(first.id) : ''}">
                        <img src="${imgFor(first,1)}" alt="${escapeHtml(first ? first.title || '' : '')}" onerror="this.onerror=null;this.src='https://picsum.photos/800/420?random=${first ? first.id : 1}'">
                    </a>
                    <div class="post-info">
                        <span class="date">Date: ${first ? (first.date || '') : ''}</span>
                        <h3>${escapeHtml(first ? first.title || '' : '')}</h3>
                        <p>${escapeHtml(first ? (first.content||'').slice(0,220) : '')}</p>
                        <div style="margin-top:10px;"><span class="category-1">${escapeHtml(first ? first.category || '' : '')}</span></div>
                    </div>
                </div>
            </div>
            <div class="recent-small">
                <div class="post-card small" data-id="${second ? second.id : ''}">
                    <a href="./pages/detail_blog.html?id=${second ? encodeURIComponent(second.id) : ''}">
                        <img src="${imgFor(second,2)}" alt="${escapeHtml(second ? second.title || '' : '')}" onerror="this.onerror=null;this.src='https://picsum.photos/400/240?random=${second ? second.id : 2}'">
                    </a>
                    <div class="post-info">
                        <span class="date">Date: ${second ? (second.date || '') : ''}</span>
                        <h3>${escapeHtml(second ? second.title || '' : '')}</h3>
                        <p>${escapeHtml(second ? (second.content||'').slice(0,120) : '')}</p>
                    </div>
                </div>

                <div class="post-card small" data-id="${third ? third.id : ''}">
                    <a href="./pages/detail_blog.html?id=${third ? encodeURIComponent(third.id) : ''}">
                        <img src="${imgFor(third,3)}" alt="${escapeHtml(third ? third.title || '' : '')}" onerror="this.onerror=null;this.src='https://picsum.photos/400/240?random=${third ? third.id : 3}'">
                    </a>
                    <div class="post-info">
                        <span class="date">Date: ${third ? (third.date || '') : ''}</span>
                        <h3>${escapeHtml(third ? third.title || '' : '')}</h3>
                        <p>${escapeHtml(third ? (third.content||'').slice(0,120) : '')}</p>
                    </div>
                </div>
            </div>
        `;
    }

    if (allBlogLink) allBlogLink.addEventListener('click', (e) => {
        e.preventDefault();
        loadAll();
    });

    if (myPostsLink) myPostsLink.addEventListener('click', (e) => {
        e.preventDefault();
        const cur = JSON.parse(localStorage.getItem('currentUser') || 'null');

        if (!cur || !cur.email) {
            window.location.href = './pages/login.html';
            return;
        }

        window.location.href = './pages/after_login.html';
    });

    // Wire category filter links (the second .categories block inside section-header)
    try {
        const cats = document.querySelectorAll('.section-header .categories');
        const catBlock = cats && cats.length > 1 ? cats[1] : null;
        if (catBlock) {
            catBlock.querySelectorAll('a').forEach(a => {
                a.style.cursor = 'pointer';
                a.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    const label = (a.textContent || '').trim();
                    const mapped = CATEGORY_MAP[label] || label;
                    // filter articles by mapped category (case-insensitive)
                    const articles = getArticles() || [];
                    const filtered = (articles || []).filter(ar => {
                        const cat = String(ar.category || '').trim().toLowerCase();
                        return cat === String(mapped || '').toLowerCase() || cat === String(label || '').toLowerCase();
                    });
                    // highlight selected
                    catBlock.querySelectorAll('a').forEach(x => x.classList.remove('cat-active'));
                    a.classList.add('cat-active');
                    // render filtered list (paginated if user logged in)
                    lastRenderedList = filtered;
                    if (currentUser) renderListPaged(filtered, 1); else renderList(filtered);
                });
            });
        }
    } catch (e) { /* ignore */ }
});