import { getArticles, getUsers, setUsers } from './data_base.js';

document.addEventListener("DOMContentLoaded", () => {
    const userProfile = document.querySelector(".user-profile");
    const dropdown = document.querySelector(".dropdown-content");
    const logoutBtn = document.querySelector(".dropdown-content a:last-child");
    const blogList = document.getElementById('blogList');
    const paginationEl = document.querySelector('.pagination');
    const PAGE_SIZE = 1; // posts per page

    if (userProfile) {
        userProfile.addEventListener("click", (e) => { e.stopPropagation(); dropdown.classList.toggle("show"); });
    }
    window.addEventListener("click", () => { if (dropdown && dropdown.classList.contains("show")) dropdown.classList.remove("show"); });

    if (logoutBtn) {
        logoutBtn.addEventListener("click", (e) => {
            e.preventDefault();
            const isConfirmed = confirm("Bạn có chắc chắn muốn đăng xuất không?");
            if (isConfirmed) {
                localStorage.removeItem("currentUser");
                showNotification("Bạn đã đăng xuất thành công!", 'success');
                setTimeout(() => { window.location.href = "../index.html"; }, 900);
            }
        });
    }

    // Profile panel helpers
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
    function closePanel() { const p = document.getElementById('profilePanel'); if (p) { p.style.width = '0'; document.getElementById('profilePanelContent').innerHTML = ''; } }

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
            // update users storage if present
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
            // update in users db
            try {
                const users = getUsers() || [];
                const idx = users.findIndex(x => String(x.email||'').toLowerCase() === String(cur.email||'').toLowerCase() || x.id === cur.id);
                if (idx !== -1) { users[idx].avatar = selectedDataUrl; setUsers(users); }
            } catch (e) {}
            // update header avatar if present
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
            // validate current password against users DB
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
        openPanel();
    }

    // wire dropdown links (view/update/change) if present
    const dropdownLinks = document.querySelectorAll('.dropdown-content a');
    if (dropdownLinks && dropdownLinks.length) {
        // order expected: view, update picture, change password, logout
        if (dropdownLinks[0]) dropdownLinks[0].addEventListener('click', (e) => { e.preventDefault(); renderViewProfile(); dropdown.classList.remove('show'); });
        if (dropdownLinks[1]) dropdownLinks[1].addEventListener('click', (e) => { e.preventDefault(); ensurePanel(); renderUpdatePicture(); dropdown.classList.remove('show'); });
        if (dropdownLinks[2]) dropdownLinks[2].addEventListener('click', (e) => { e.preventDefault(); ensurePanel(); renderChangePassword(); dropdown.classList.remove('show'); });
    }

    // render only current user's articles
    function escapeHtml(str) { if (typeof str !== 'string') return str || ''; return str.replace(/[&<>\"]/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[s])); }

    function render(list, page = 1) {
        if (!blogList) return;
        blogList.innerHTML = '';
        if (!list || list.length === 0) { blogList.innerHTML = '<div style="padding:20px;color:#6b7280;text-align:center">Không có bài viết</div>'; renderPagination(0,1); return; }

        const total = list.length;
        const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
        const p = Math.max(1, Math.min(page, totalPages));
        const start = (p - 1) * PAGE_SIZE;
        const subset = list.slice(start, start + PAGE_SIZE);

        subset.forEach(a => {
            const card = document.createElement('div'); card.className = 'blog-card';
            card.dataset.id = a.id || '';
            let imgSrc = String(a.image || '');
            if (imgSrc.startsWith('./')) imgSrc = imgSrc.replace(/^\.\//, '/');
            if (!imgSrc) imgSrc = 'https://picsum.photos/400/240';
            card.innerHTML = `
                <img src="${imgSrc}">
                <div class="blog-content">
                    <p>Date : ${a.date || ''}</p>
                    <div class="date"><h3>${escapeHtml(a.title||'')}</h3></div>
                    <p class="op">${escapeHtml((a.content||'').slice(0,180))}${(a.content||'').length>180?'…':''}</p>
                    <div class="name-content"><button class="name-blog-1">${escapeHtml(a.category||'')}</button>
                    <button class="edit">Edit your post</button></div>
                </div>
            `;
            blogList.appendChild(card);
        });

        renderPagination(totalPages, p);
    }

    function renderPagination(totalPages, currentPage) {
        if (!paginationEl) return;
        paginationEl.innerHTML = '';
        if (totalPages <= 1) return;

        const prev = document.createElement('a'); prev.href = '#'; prev.className = 'prev'; prev.textContent = '← Previous';
        if (currentPage === 1) prev.classList.add('disabled');
        paginationEl.appendChild(prev);

        const pageNumbers = document.createElement('div'); pageNumbers.className = 'page-numbers';
        for (let i = 1; i <= totalPages; i++) {
            const span = document.createElement('span'); span.textContent = String(i);
            if (i === currentPage) span.className = 'active';
            pageNumbers.appendChild(span);
        }
        paginationEl.appendChild(pageNumbers);

        const next = document.createElement('a'); next.href = '#'; next.className = 'next'; next.textContent = 'Next →';
        if (currentPage === totalPages) next.classList.add('disabled');
        paginationEl.appendChild(next);

        // click handlers
        prev.addEventListener('click', function (e) { e.preventDefault(); if (currentPage > 1) render(mine, currentPage - 1); });
        next.addEventListener('click', function (e) { e.preventDefault(); if (currentPage < totalPages) render(mine, currentPage + 1); });
        pageNumbers.addEventListener('click', function (e) {
            const span = e.target.closest && e.target.closest('span');
            if (!span) return;
            const num = Number(span.textContent) || 1;
            render(mine, num);
        });
    }

    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    const articles = getArticles() || [];
    const mine = currentUser ? articles.filter(a => String(a.authorEmail||'').toLowerCase() === String(currentUser.email||'').toLowerCase()) : [];
    // initial render page 1
    render(mine, 1);

    // delegate edit clicks once
    if (blogList) {
        blogList.addEventListener('click', function (e) {
            const btn = e.target.closest && e.target.closest('.edit');
            if (!btn) return;
            const card = btn.closest && btn.closest('.blog-card');
            const aid = card && card.dataset.id;
            if (aid) {
                window.location.href = '../pages/update_form.html?id=' + encodeURIComponent(aid);
            } else {
                window.location.href = '../pages/form.html';
            }
        });
    }
});