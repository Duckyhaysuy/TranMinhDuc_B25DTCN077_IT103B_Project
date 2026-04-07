import { getArticles } from './data_base.js';

document.addEventListener('DOMContentLoaded', () => {
    const authButtons = document.getElementById('authButtons');
    const currentUser = JSON.parse(localStorage.getItem('currentUser'));
    const blogList = document.getElementById('blogList');

    // render header when logged in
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
            userProfileEl.addEventListener('click', (e) => { e.stopPropagation(); dropdownEl.classList.toggle('show'); });
            window.addEventListener('click', () => { if (dropdownEl.classList.contains('show')) dropdownEl.classList.remove('show'); });
        }
        const logoutBtn = document.getElementById('headerLogout');
        if (logoutBtn) logoutBtn.addEventListener('click', (e) => { e.preventDefault(); localStorage.removeItem('currentUser'); window.location.href = '../pages/login.html'; });
    }

    // render only posts authored by current user
    function renderList(list) {
        if (!blogList) return;
        blogList.innerHTML = '';
        if (!list || list.length === 0) {
            blogList.innerHTML = '<div style="padding:20px;color:#6b7280;text-align:center">Bạn chưa có bài viết.</div>';
            return;
        }
        list.forEach((a, idx) => {
            const card = document.createElement('div');
            card.className = 'blog-card';
            card.dataset.id = a.id || idx;
            const imgSrc = a.image || ('../assets/images/index' + ((idx % 6) + 1) + '.jpg');
            card.innerHTML = `
                <img src="${imgSrc}" onerror="this.src='../assets/images/index1.jpg'">
                <div class="blog-content">
                    <p>Date : ${a.date || ''}</p>
                    <div class="date"><h3>${(a.title||'')}</h3></div>
                    <p class="op">${(a.content||'').slice(0,200)}</p>
                    <div class="name-content"><button class="name-blog">${(a.category||'')}</button><button class="edit">Edit your post</button></div>
                </div>
            `;
            blogList.appendChild(card);
        });
    }

    function loadMyPosts() {
        const articles = getArticles() || [];
        if (!currentUser) { renderList([]); return; }
        const mine = articles.filter(a => String(a.authorEmail||'').toLowerCase() === String(currentUser.email||'').toLowerCase());
        renderList(mine);
    }

    loadMyPosts();

    // delegate edit clicks once
    if (blogList) {
        blogList.addEventListener('click', function (e) {
            const btn = e.target.closest && e.target.closest('.edit');
            if (!btn) return;
            const card = btn.closest && btn.closest('.blog-card');
            const aid = card && (card.dataset.id || card.id.replace(/^blog-/, ''));
            if (aid) window.location.href = '../pages/update_form.html?id=' + encodeURIComponent(aid);
        });
    }
});
