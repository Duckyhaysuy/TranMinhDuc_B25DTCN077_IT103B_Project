document.addEventListener('DOMContentLoaded', function () {
	const profile = document.getElementById('profileMenu');
	const dropdown = document.getElementById('profileDropdown');

	function closeDropdown() {
		if (!profile) return;
		profile.classList.remove('open');
	}

	if (profile) {
		profile.addEventListener('click', function (e) {
			e.stopPropagation();
			profile.classList.toggle('open');
		});

		document.addEventListener('click', function (e) {
			if (!profile.contains(e.target)) closeDropdown();
		});

		// Optional: close with Escape
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape') closeDropdown();
		});
	}

	// simple search behavior (no backend) — focus on input when user presses '/'
	const searchInput = document.getElementById('globalSearch');
	document.addEventListener('keypress', function (e) {
		if (e.key === '/') {
			e.preventDefault();
			if (searchInput) searchInput.focus();
		}
	});
	// panel elements
	const panel = document.getElementById('slidePanel');
	const panelContent = document.getElementById('panelContent');
	const panelClose = document.getElementById('panelClose');

	function openPanel() {
		if (!panel) return;
		panel.setAttribute('aria-hidden', 'false');
	}

	function closePanel() {
		if (!panel) return;
		panel.setAttribute('aria-hidden', 'true');
		panelContent.innerHTML = '';
	}

	panelClose && panelClose.addEventListener('click', closePanel);

	// wire profile links
	document.querySelectorAll('.profile-links a').forEach(function (a) {
		a.addEventListener('click', function (e) {
			e.preventDefault();
			const action = a.getAttribute('data-action');
			profile.classList.remove('open');
			if (action === 'logout') return renderLogoutConfirm();
			if (action === 'view-profile') return renderViewProfile();
			if (action === 'update-picture') return renderUpdatePicture();
			if (action === 'change-password') return renderChangePassword();
		});
	});

	function getCurrentUser() {
		try {
			const raw = localStorage.getItem('currentUser') || localStorage.getItem('user');
			return raw ? JSON.parse(raw) : { name: 'Rikkei', email: 'rikkei@gmail.com', avatar: 'https://i.pravatar.cc/40' };
		} catch (e) { return { name: 'Rikkei', email: 'rikkei@gmail.com', avatar: 'https://i.pravatar.cc/40' }; }
	}

	function saveCurrentUser(user) {
		try { localStorage.setItem('user', JSON.stringify(user)); } catch (e) { }
		try { localStorage.setItem('currentUser', JSON.stringify(user)); } catch (e) { }
	}

	function updateHeaderAvatars(url) {
		document.querySelectorAll('.profile-avatar').forEach(function (img) { img.src = url; });
		// also update any other avatar images in page
		document.querySelectorAll('#avatar, .user img').forEach(function (img) { img.src = url; });
	}

	function renderViewProfile() {
		const u = getCurrentUser();
		panelContent.innerHTML = `
			<div class="profile-card">
				<img class="avatar-preview" src="${u.avatar}" alt="avatar">
				<div class="profile-meta">
					<h3>${u.name}</h3>
					<p class="email">${u.email}</p>
				</div>
			</div>
			<p class="muted">View and manage your profile information.</p>
			<div class="panel-actions">
				<button class="btn primary" id="editProfileBtn">Edit profile</button>
				<button class="btn" id="closePanelBtn">Close</button>
			</div>
		`;
		document.getElementById('closePanelBtn').addEventListener('click', closePanel);
		document.getElementById('editProfileBtn').addEventListener('click', renderEditProfile);
		openPanel();
	}

	function renderEditProfile() {
		const u = getCurrentUser();
		panelContent.innerHTML = `
			<h3>Edit profile</h3>
			<div class="form-row">
				<label for="editName">Name</label>
				<input id="editName" type="text" value="${u.name}">
			</div>
			<div class="form-row">
				<label for="editEmail">Email</label>
				<input id="editEmail" type="email" value="${u.email}">
			</div>
			<div class="panel-actions">
				<button class="btn primary" id="saveProfileBtn">Save</button>
				<button class="btn" id="cancelEditBtn">Cancel</button>
			</div>
		`;
		document.getElementById('cancelEditBtn').addEventListener('click', renderViewProfile);
		document.getElementById('saveProfileBtn').addEventListener('click', function () {
			const name = document.getElementById('editName').value.trim();
			const email = document.getElementById('editEmail').value.trim();
			const user = getCurrentUser();
			user.name = name || user.name;
			user.email = email || user.email;
			saveCurrentUser(user);
			renderViewProfile();
		});
		openPanel();
	}

	function renderUpdatePicture() {
		const u = getCurrentUser();
		panelContent.innerHTML = `
			<h3>Update profile picture</h3>
			<div class="update-pic">
				<img class="avatar-preview large" id="previewAvatar" src="${u.avatar}" alt="avatar">
				<div class="file-row">
					<input type="file" id="avatarFile" accept="image/*">
				</div>
			</div>
			<div class="panel-actions">
				<button class="btn primary" id="saveAvatarBtn">Save</button>
				<button class="btn" id="cancelAvatarBtn">Cancel</button>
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
			if (!selectedDataUrl) {
				showNotification('Please choose an image first.', 'error');
				return;
			}
			const user = getCurrentUser();
			user.avatar = selectedDataUrl;
			saveCurrentUser(user);
			updateHeaderAvatars(selectedDataUrl);
			closePanel();
		});
		openPanel();
	}

	function renderChangePassword() {
		// render change-password form
		if (!panelContent) return;
		panelContent.innerHTML = `
			<h3>Change password</h3>
			<div class="form-row">
				<label for="currentPass">Current password</label>
				<input type="password" id="currentPass">
			</div>
			<div class="form-row">
				<label for="newPass">New password</label>
				<input type="password" id="newPass">
			</div>
			<div class="form-row">
				<label for="confirmPass">Confirm new password</label>
				<input type="password" id="confirmPass">
			</div>
			<div class="panel-actions">
				<button class="btn primary" id="changePassBtn">Change</button>
				<button class="btn" id="cancelPassBtn">Cancel</button>
			</div>
			<p class="muted" style="margin-top:12px;">This demo does not contact a server — it's a front-end preview.</p>
		`;
		document.getElementById('cancelPassBtn').addEventListener('click', closePanel);
		document.getElementById('changePassBtn').addEventListener('click', function () {
			const curp = document.getElementById('currentPass').value || '';
			const n = document.getElementById('newPass').value || '';
			const c = document.getElementById('confirmPass').value || '';
			if (!n || n.length < 6) { showNotification('New password must be at least 6 characters', 'error'); return; }
			if (n !== c) { showNotification('New password and confirmation do not match', 'error'); return; }
			try {
				const cur = getCurrentUser() || {};
				let users = [];
				try { users = JSON.parse(localStorage.getItem('users') || '[]'); } catch (e) { users = []; }
				if (!Array.isArray(users)) users = [];
				const idx = users.findIndex(u => String(u.email||'').toLowerCase() === String(cur.email||'').toLowerCase() || u.id === cur.id);
				if (idx === -1) { showNotification('User not found', 'error'); return; }
				if (String(users[idx].password || '') !== String(curp)) { showNotification('Current password is incorrect', 'error'); return; }
				users[idx].password = n;
				localStorage.setItem('users', JSON.stringify(users));
				// update lightweight 'user' and 'currentUser' if present
				try {
					const storedRaw = localStorage.getItem('user');
					if (storedRaw) {
						const stored = JSON.parse(storedRaw);
						if (String(stored.email||'').toLowerCase() === String(cur.email||'').toLowerCase() || stored.id === cur.id) {
							stored.password = n;
							saveCurrentUser(stored);
						}
					}
				} catch (e) { /* ignore */ }
				showNotification('Password changed successfully.', 'success');
				closePanel();
			} catch (e) { showNotification('Error updating password', 'error'); }
		});
		openPanel();
	}

	function doLogout() {
		// clear auth keys — adapt if your app uses different keys
		try { localStorage.removeItem('user'); localStorage.removeItem('currentUser'); localStorage.removeItem('token'); } catch (e) { }
		// redirect to login page
		window.location.href = '../pages/login.html';
	}


	// Render a centered confirmation modal for logout (no alert)
	function renderLogoutConfirm() {
		// if modal exists, reuse
		let modal = document.getElementById('logoutConfirmModal');
		if (!modal) {
			modal = document.createElement('div');
			modal.id = 'logoutConfirmModal';
			modal.style.position = 'fixed';
			modal.style.inset = '0';
			modal.style.display = 'flex';
			modal.style.alignItems = 'center';
			modal.style.justifyContent = 'center';
			modal.style.zIndex = '9999';
			modal.innerHTML = `
				<div class="lc-backdrop" style="position:absolute;inset:0;background:rgba(2,6,23,0.45);"></div>
				<div class="lc-dialog" role="dialog" aria-modal="true" style="position:relative;background:#fff;border-radius:10px;padding:18px;max-width:420px;width:92%;box-shadow:0 12px 40px rgba(2,6,23,0.2);z-index:10000;">
					<h3 style="margin:0 0 8px;">Xác nhận đăng xuất</h3>
					<p style="margin:0 0 12px;color:#6b7280;">Bạn có chắc chắn muốn đăng xuất khỏi tài khoản không?</p>
					<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px;">
						<button id="logoutCancelBtn" class="btn">Hủy</button>
						<button id="logoutConfirmBtn" class="btn primary">Đăng xuất</button>
					</div>
				</div>
			`;
			document.body.appendChild(modal);
			// attach handlers
			document.getElementById('logoutCancelBtn').addEventListener('click', function () { modal.remove(); });
			document.getElementById('logoutConfirmBtn').addEventListener('click', function () { modal.remove(); doLogout(); });
			// close when clicking backdrop
			modal.querySelector('.lc-backdrop').addEventListener('click', function () { modal.remove(); });
		} else {
			// already exists — show it
			modal.style.display = 'flex';
			const cancel = modal.querySelector('#logoutCancelBtn');
			const confirm = modal.querySelector('#logoutConfirmBtn');
			if (cancel) cancel.onclick = () => modal.remove();
			if (confirm) confirm.onclick = () => { modal.remove(); doLogout(); };
		}
	}

	// expose useful functions so other scripts (index.js, after_login.js) can reuse them
	try {
		window.renderViewProfile = renderViewProfile;
		window.renderUpdatePicture = renderUpdatePicture;
		window.renderChangePassword = renderChangePassword;
		window.renderLogoutConfirm = renderLogoutConfirm;
		window.openHeaderPanel = openPanel;
		window.closeHeaderPanel = closePanel;
	} catch (e) {}
});
