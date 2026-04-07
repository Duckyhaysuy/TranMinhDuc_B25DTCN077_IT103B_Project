document.addEventListener('DOMContentLoaded', function () {
	const params = new URLSearchParams(window.location.search);
	const id = Number(params.get('id')) || null;
	const form = document.getElementById('articleForm');
	if (!form) return;

	const titleEl = document.getElementById('title');
	const categoryEl = document.getElementById('category');
	const moodEl = document.getElementById('mood');
	const contentEl = document.getElementById('content');
	const statusRadios = document.getElementsByName('status');
	const imageInput = document.getElementById('imageInput');
	const imagePreview = document.getElementById('imagePreview');
	const uploadText = document.getElementById('uploadText');
	const submitBtn = document.getElementById('addBtn');

	// close button behaviour: if admin -> article_manager, else -> after_login
	const closeBtn = document.getElementById('closeBtn');
	if (closeBtn) {
		closeBtn.addEventListener('click', function (ev) {
			ev.preventDefault();
			let cur = null;
			try { cur = JSON.parse(localStorage.getItem('currentUser') || 'null'); } catch (e) { cur = null; }
			if (cur && cur.role === 'admin') {
				window.location.href = 'article_manager.html';
			} else {
				window.location.href = 'after_login.html';
			}
		});
	}

	let articles = JSON.parse(localStorage.getItem('articles') || 'null') || [];
	const article = articles.find(a => Number(a.id) === id);
	if (!article) {
		alert('Bài viết không tồn tại');
		window.location.href = 'article_manager.html';
		return;
	}

	// prefill
	titleEl.value = article.title || '';
	categoryEl.value = article.category || '';
	moodEl.value = article.mood || 'happy';
	contentEl.value = article.content || '';
	if (article.status && typeof article.status === 'string') {
		for (const r of statusRadios) {
			if (r.value === (article.status.toLowerCase() === 'private' ? 'private' : 'public')) {
				r.checked = true; break;
			}
		}
	}
	if (article.image) {
		imagePreview.src = article.image;
		uploadText.textContent = '';
	}

	// populate category select from entries (categories) and ensure current is present
	function populateCategorySelect(selectEl, selected) {
		if (!selectEl) return;
		let cats = [];
		try { cats = JSON.parse(localStorage.getItem('entries') || '[]'); } catch (e) { cats = []; }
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
		// if the current article's category is not in list, add it so it remains selectable
		if (selected && !Array.from(selectEl.options).some(o => o.value === selected)) {
			const opt = document.createElement('option'); opt.value = selected; opt.textContent = selected; selectEl.appendChild(opt);
		}
		if (selected) selectEl.value = selected;
	}
	populateCategorySelect(categoryEl, article.category || '');

	// image selection handling
	let selectedImageData = null;
	if (imageInput) {
		imageInput.addEventListener('change', function (ev) {
			const file = ev.target.files && ev.target.files[0];
			if (!file) return;
			const reader = new FileReader();
			reader.onload = function (e) {
				selectedImageData = e.target.result;
				if (imagePreview) imagePreview.src = selectedImageData;
				if (uploadText) uploadText.textContent = file.name;
			};
			reader.readAsDataURL(file);
		});
	}

	form.addEventListener('submit', function (e) {
		e.preventDefault();

		function showError(el, msg) {
			removeError(el);
			const err = document.createElement('div');
			err.className = 'error-msg';
			err.style.color = '#ef4444';
			err.style.fontSize = '13px';
			err.style.marginTop = '6px';
			err.textContent = msg;
			if (el.parentNode) el.parentNode.appendChild(err);
		}
		function removeError(el) {
			if (!el || !el.parentNode) return;
			const existing = el.parentNode.querySelector('.error-msg');
			if (existing) existing.remove();
		}

		// clear previous errors
		[titleEl, categoryEl, moodEl, contentEl].forEach(removeError);

		const title = titleEl.value.trim();
		const category = categoryEl.value.trim();
		const mood = moodEl.value;
		const content = contentEl.value.trim();
		let status = 'Public';
		for (const r of statusRadios) { if (r.checked) { status = r.value === 'private' ? 'Private' : 'Public'; break; } }

		let valid = true;
		if (!title) { showError(titleEl, 'Tiêu đề không được để trống'); valid = false; }
		if (!category) { showError(categoryEl, 'Vui lòng chọn chủ đề'); valid = false; }
		if (!mood) { showError(moodEl, 'Vui lòng chọn mood'); valid = false; }
		if (!content) { showError(contentEl, 'Nội dung không được để trống'); valid = false; }
		if (!valid) {
			if (!title) titleEl.focus(); else if (!category) categoryEl.focus(); else if (!mood) moodEl.focus(); else if (!content) contentEl.focus();
			return;
		}

		// update fields
		article.title = title;
		article.category = category;
		article.mood = mood;
		article.content = content;
		article.status = status;
		if (selectedImageData) article.image = selectedImageData;

		// save articles
		try { localStorage.setItem('articles', JSON.stringify(articles)); } catch (err) { console.error(err); }

		// also update entries collection if it contains article-like items
		try {
			const raw2 = localStorage.getItem('entries');
			if (raw2) {
				const parsed = JSON.parse(raw2);
				if (Array.isArray(parsed) && parsed.length && parsed[0].hasOwnProperty('title')) {
					const idx = parsed.findIndex(x => Number(x.id) === Number(article.id));
					if (idx > -1) {
						parsed[idx] = article;
						localStorage.setItem('entries', JSON.stringify(parsed));
					}
				}
			}
		} catch (err) { console.error(err); }

		// go back depending on role: admin -> article_manager, user -> after_login
		try {
			const cur = JSON.parse(localStorage.getItem('currentUser') || 'null');
			if (cur && cur.role === 'admin') {
				window.location.href = 'article_manager.html';
			} else {
				window.location.href = 'after_login.html';
			}
		} catch (e) {
			window.location.href = 'article_manager.html';
		}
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
