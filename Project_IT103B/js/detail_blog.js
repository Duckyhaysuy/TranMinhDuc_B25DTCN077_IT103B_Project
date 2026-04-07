import { getArticles } from './data_base.js';

document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const container = document.querySelector('.container');
    if (!container) return;

    const articles = getArticles() || [];
    const art = articles.find(a => String(a.id) === String(id));
    if (!art) {
        container.innerHTML = '<p style="padding:20px;color:#6b7280">Bài viết không tồn tại.</p>';
        return;
    }

    // render post
    const author = art.authorEmail || '';
    const avatar = (JSON.parse(localStorage.getItem('users')||'[]').find(u=>u.email===author) || {}).avatar || ('https://i.pravatar.cc/64?u=' + encodeURIComponent(author));
    const img = String(art.image || '').startsWith('./') ? String(art.image).replace(/^\.\//,'/') : (art.image || 'https://picsum.photos/600/360');

    const out = document.createElement('div');
    out.innerHTML = `
        <div class="back-btn"><a href="../index.html"><i class="fa-solid fa-chevron-left"></i></a></div>
        <div class="post-section">
            <div class="left-avatar"><img src="${avatar}" alt=""></div>
            <div class="post-box">
                <h2>${escapeHtml(art.title||'')}</h2>
                <img src="${img}" alt="" style="max-width:100%;margin:12px 0;border-radius:8px">
                <p>${escapeHtml(art.content||'')}</p>
                <div class="post-actions">
                    <span id="likeCount">0 Like <i class="fa-regular fa-thumbs-up"></i></span>
                    <span id="replyCount">0 Replies <i class="fa-regular fa-comment"></i></span>
                </div>
            </div>
        </div>
        <div id="commentsRoot" style="margin-top:18px"></div>
        <div id="commentFormRoot" style="margin-top:12px"></div>
    `;
    container.innerHTML = '';
    container.appendChild(out);

    // comments storage (support threaded comments with parentId)
    function loadComments() {
        try { return JSON.parse(localStorage.getItem('comments')||'[]'); } catch(e) { return []; }
    }
    function saveComments(c) { localStorage.setItem('comments', JSON.stringify(c)); }

    // Render threaded comments
    function renderComments() {
        const root = document.getElementById('commentsRoot');
        const all = (loadComments() || []).filter(c => String(c.articleId) === String(art.id));
        const replyCount = document.getElementById('replyCount');
        replyCount.textContent = `${all.length} Replies `;
        root.innerHTML = '';
        if (all.length === 0) {
            root.innerHTML = '<div style="padding:12px;color:#6b7280">Chưa có bình luận nào</div>';
            return;
        }

        // build map of parentId -> children
        const byParent = {};
        all.forEach(c => {
            const pid = c.parentId == null ? 'root' : String(c.parentId);
            if (!byParent[pid]) byParent[pid] = [];
            byParent[pid].push(c);
        });

        const currentUser = JSON.parse(localStorage.getItem('currentUser')||'null');
        const isAdmin = currentUser && (currentUser.role === 'admin');

        function renderNode(comment, level = 0) {
            const div = document.createElement('div');
            div.className = 'comment-box';
            div.style.marginLeft = (level * 18) + 'px';
            div.dataset.cid = comment.id;
            const author = escapeHtml(comment.author || 'Anonymous');
            const date = escapeHtml(comment.date || '');
            const avatar = comment.avatar || 'https://i.pravatar.cc/35';
            const canEdit = currentUser && (String(currentUser.email||'').toLowerCase() === String((comment.authorEmail||'') || comment.email || '').toLowerCase() || isAdmin || String(comment.author||'').toLowerCase() === ((currentUser.firstname||'') + (currentUser.lastname ? ' ' + currentUser.lastname : '') || (currentUser.email||'')).toLowerCase());

            div.innerHTML = `
                <img src="${avatar}" alt="" />
                <div class="comment-content">
                    <p class="comment-text">${escapeHtml(comment.text)}</p>
                    <div class="comment-meta"><small>${author} • ${date}</small></div>
                    <div class="comment-actions">
                        <button class="reply-btn">Reply</button>
                        ${canEdit ? '<button class="edit-btn">Edit</button>' : ''}
                        ${canEdit ? '<button class="delete-btn">Delete</button>' : ''}
                    </div>
                    <div class="comment-replies"></div>
                </div>
            `;

            // reply handler
            const replyBtn = div.querySelector('.reply-btn');
            replyBtn.addEventListener('click', () => {
                renderInlineReply(div.querySelector('.comment-replies'), comment.id);
            });

            // edit handler
            const editBtn = div.querySelector('.edit-btn');
            if (editBtn) {
                editBtn.addEventListener('click', () => {
                    const textEl = div.querySelector('.comment-text');
                    const old = comment.text || '';
                    const ta = document.createElement('textarea');
                    ta.value = old;
                    ta.style.width = '100%';
                    ta.style.padding = '8px';
                    const actions = document.createElement('div'); actions.style.marginTop = '6px';
                    const save = document.createElement('button'); save.textContent = 'Save'; save.style.marginRight = '8px';
                    const cancel = document.createElement('button'); cancel.textContent = 'Cancel';
                    actions.appendChild(save); actions.appendChild(cancel);
                    const content = div.querySelector('.comment-content');
                    content.insertBefore(ta, content.querySelector('.comment-replies'));
                    content.insertBefore(actions, content.querySelector('.comment-replies'));
                    textEl.style.display = 'none';
                    editBtn.style.display = 'none';
                    if (div.querySelector('.delete-btn')) div.querySelector('.delete-btn').style.display = 'none';

                    save.addEventListener('click', () => {
                        const val = ta.value.trim();
                        if (!val) return showNotification('Comment cannot be empty','error');
                        // persist
                        const allComments = loadComments();
                        const idx = allComments.findIndex(x => String(x.id) === String(comment.id));
                        if (idx !== -1) {
                            allComments[idx].text = val;
                            saveComments(allComments);
                            comment.text = val;
                            textEl.textContent = escapeHtml(val);
                        }
                        ta.remove(); actions.remove(); textEl.style.display = ''; if (editBtn) editBtn.style.display = ''; if (div.querySelector('.delete-btn')) div.querySelector('.delete-btn').style.display = '';
                    });

                    cancel.addEventListener('click', () => {
                        ta.remove(); actions.remove(); textEl.style.display = ''; if (editBtn) editBtn.style.display = ''; if (div.querySelector('.delete-btn')) div.querySelector('.delete-btn').style.display = '';
                    });
                });
            }

            // delete handler
            const deleteBtn = div.querySelector('.delete-btn');
            if (deleteBtn) {
                deleteBtn.addEventListener('click', () => {
                    openConfirmModal('Xác nhận xóa', 'Xóa bình luận này sẽ xóa cả các trả lời. Bạn có muốn tiếp tục?', () => {
                        // cascade delete
                        let allComments = loadComments();
                        const toRemove = new Set();
                        function mark(id) { toRemove.add(String(id)); const children = allComments.filter(cc => String(cc.parentId) === String(id)); children.forEach(ch => mark(ch.id)); }
                        mark(comment.id);
                        allComments = allComments.filter(c => !toRemove.has(String(c.id)));
                        saveComments(allComments);
                        renderComments();
                    });
                });
            }

            // render children
            const children = byParent[String(comment.id)] || [];
            const repliesContainer = div.querySelector('.comment-replies');
            children.forEach(ch => {
                repliesContainer.appendChild(renderNode(ch, level + 1));
            });

            return div;
        }

        // render root-level comments
        const roots = byParent['root'] || [];
        roots.forEach(r => root.appendChild(renderNode(r, 0)));
    }

    function renderCommentForm() {
        const root = document.getElementById('commentFormRoot');
        const currentUser = JSON.parse(localStorage.getItem('currentUser')||'null');
        const authorName = currentUser ? ((currentUser.firstname||'') + (currentUser.lastname ? ' ' + currentUser.lastname : '')) || currentUser.email : '';
        const avatarUrl = currentUser ? (currentUser.avatar || ('https://i.pravatar.cc/40?u=' + encodeURIComponent(currentUser.email||''))) : 'https://i.pravatar.cc/40';

        const form = document.createElement('div');
        form.innerHTML = `
            <div style="display:flex;gap:8px;align-items:flex-start">
                <img src="${avatarUrl}" style="width:40px;height:40px;border-radius:50%" />
                <div style="flex:1">
                    <textarea id="newCommentText" rows="3" style="width:100%;padding:8px;border-radius:6px;border:1px solid #e6eefc" placeholder="Viết bình luận..."></textarea>
                    <div style="display:flex;justify-content:flex-end;margin-top:8px"><button id="postCommentBtn" style="padding:8px 12px;background:#2563eb;color:#fff;border-radius:6px;border:none">Bình luận</button></div>
                </div>
            </div>
        `;
        root.innerHTML = '';
        root.appendChild(form);

        document.getElementById('postCommentBtn').addEventListener('click', () => {
            const txt = document.getElementById('newCommentText').value.trim();
            if (!txt) return showNotification ? showNotification('Vui lòng nhập bình luận','error') : alert('Vui lòng nhập bình luận');
            const all = loadComments();
            const c = {
                id: Date.now(),
                articleId: art.id,
                parentId: null,
                author: authorName || 'Anonymous',
                authorEmail: currentUser ? currentUser.email : '',
                avatar: avatarUrl,
                text: txt,
                date: new Date().toLocaleString()
            };
            all.push(c);
            saveComments(all);
            document.getElementById('newCommentText').value = '';
            renderComments();
            const likeEl = document.getElementById('replyCount');
            // updated by renderComments
        });
    }

    // render inline reply form inside a container, for a given parentId
    function renderInlineReply(container, parentId) {
        if (!container) return;
        // if user not logged in, prompt to login
        const currentUser = JSON.parse(localStorage.getItem('currentUser')||'null');
        if (!currentUser) { showNotification ? showNotification('Bạn cần đăng nhập để trả lời','error') : alert('Bạn cần đăng nhập để trả lời'); return; }
        // clear existing inline forms inside this container
        const existing = container.querySelector('.inline-reply');
        if (existing) existing.remove();
        const div = document.createElement('div');
        div.className = 'inline-reply';
        div.style.marginTop = '8px';
        div.innerHTML = `<textarea class="inline-text" rows="3" style="width:100%;padding:8px;border-radius:6px;border:1px solid #e6eefc"></textarea><div style="display:flex;justify-content:flex-end;margin-top:6px"><button class="inline-cancel" style="margin-right:8px">Cancel</button><button class="inline-post">Reply</button></div>`;
        container.appendChild(div);
        const ta = div.querySelector('.inline-text');
        const post = div.querySelector('.inline-post');
        const cancel = div.querySelector('.inline-cancel');
        post.addEventListener('click', () => {
            const v = ta.value.trim();
            if (!v) return showNotification ? showNotification('Vui lòng nhập nội dung','error') : alert('Vui lòng nhập nội dung');
            const all = loadComments();
            const cur = JSON.parse(localStorage.getItem('currentUser')||'null');
            const c = { id: Date.now(), articleId: art.id, parentId: parentId, author: ((cur.firstname||'') + (cur.lastname ? ' ' + cur.lastname : '')) || cur.email || 'Anonymous', authorEmail: cur.email||'', avatar: cur.avatar || ('https://i.pravatar.cc/40?u=' + encodeURIComponent(cur.email||'')), text: v, date: new Date().toLocaleString() };
            all.push(c); saveComments(all); renderComments();
        });
        cancel.addEventListener('click', () => { div.remove(); });
    }

    // simple confirm modal used for delete confirmations
    function openConfirmModal(title, message, onConfirm) {
        let modal = document.getElementById('dc_confirm_modal');
        if (!modal) {
            modal = document.createElement('div'); modal.id = 'dc_confirm_modal';
            modal.style.position = 'fixed'; modal.style.inset = '0'; modal.style.display = 'flex'; modal.style.alignItems = 'center'; modal.style.justifyContent = 'center'; modal.style.zIndex = 9999;
            modal.innerHTML = `<div style="position:absolute;inset:0;background:rgba(0,0,0,0.45)"></div><div style="background:#fff;padding:18px;border-radius:10px;z-index:10000;max-width:420px;width:90%"><h3 style="margin:0 0 8px">${escapeHtml(title)}</h3><p style="margin:0 0 12px">${escapeHtml(message)}</p><div style="display:flex;justify-content:flex-end;gap:8px"><button id="dc_cancel_btn">Hủy</button><button id="dc_confirm_btn" style="background:#ef4444;color:#fff;border:none;padding:8px 12px;border-radius:6px">Xóa</button></div></div>`;
            document.body.appendChild(modal);
        }
        modal.style.display = 'flex';
        const cancel = modal.querySelector('#dc_cancel_btn');
        const confirm = modal.querySelector('#dc_confirm_btn');
        cancel.onclick = () => { modal.style.display = 'none'; };
        confirm.onclick = () => { modal.style.display = 'none'; onConfirm && onConfirm(); };
    }

    renderComments();
    renderCommentForm();

    // small helper
    function escapeHtml(s) { if (typeof s !== 'string') return s || ''; return s.replace(/[&<>\"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch])); }
});
