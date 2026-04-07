const defaultUsers = [
    { id: 1, firstname: "Lê", lastname: "Minh Thu", email: "minhthu@gmail.com", password: "123456", role: "user" },
    { id: 2, firstname: "Vũ", lastname: "Hồng Vân", email: "hongvan@yahoo.com", password: "abc123", role: "user" },
    { id: 3, firstname: "Nguyễn", lastname: "Gia Bảo", email: "giabaonguyen99@gmail.com", password: "uni456", role: "admin" }
];

const defaultEntries = [
    { id: 1, name: "Nhật ký học tập" },
    { id: 2, name: "Nhật ký mục tiêu và kế hoạch" },
    { id: 3, name: "Nhật ký trải nghiệm- học qua đời sống" }
];

const defaultArticles = [
    { id: 1, title: "Deadline đầu tiên của kỳ học", category: "Nhật ký học tập", content: "Hôm nay mình vừa nộp xong bài tập lớn. Mệt nhưng thấy rất nhẹ nhõm!", mood: "Căng thẳng", status: "Private", image: "./assets/images/index1.jpg", date: "2025-02-23", authorEmail: "minhthu@gmail.com" },
    { id: 2, title: "Cà phê chiều chủ nhật", category: "Nhật ký trải nghiệm- học qua đời sống", content: "Ngồi một mình trong quán quen, nghe nhạc lofi và viết vài dòng nhật ký...", mood: "Thư giãn", status: "Public", image: "./assets/images/index2.jpg", date: "2025-03-15", authorEmail: "hongvan@yahoo.com" }
];

function ensureLocal(key, data) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) {
            // normalize emails when seeding users
            if (key === 'users') {
                data = data.map(u => ({ ...u, email: String(u.email).toLowerCase() }));
            }
            localStorage.setItem(key, JSON.stringify(data));
        }
    } catch (e) {
        localStorage.setItem(key, JSON.stringify(data));
    }
}

// Initialize defaults on load so Live Server can use localStorage as the DB
ensureLocal('users', defaultUsers);
ensureLocal('entries', defaultEntries);
ensureLocal('articles', defaultArticles);

// Defensive: if `users` exists but is malformed (not an array or missing required fields), reset to defaults
try {
    const rawUsers = localStorage.getItem('users');
    let parsed = null;
    if (rawUsers) parsed = JSON.parse(rawUsers);
    const usersOk = Array.isArray(parsed) && parsed.length > 0 && parsed.every(u => u && typeof u === 'object' && ('email' in u) && ('password' in u));
    if (!usersOk) {
        const seed = defaultUsers.map(u => ({ ...u, email: String(u.email).toLowerCase() }));
        localStorage.setItem('users', JSON.stringify(seed));
    }
} catch (e) {
    const seed = defaultUsers.map(u => ({ ...u, email: String(u.email).toLowerCase() }));
    localStorage.setItem('users', JSON.stringify(seed));
}

// Normalize stored article image paths so they point to assets when appropriate
try {
    const raw = localStorage.getItem('articles');
    if (raw) {
        const arr = JSON.parse(raw) || [];
        let changed = false;
        const fixed = arr.map(a => {
            if (!a || typeof a !== 'object') return a;
            const img = String(a.image || '');
            // normalize leading ./ to root-based path so pages from subfolders resolve correctly
            if (img.startsWith('./')) {
                a.image = img.replace(/^\.\//, '/');
                changed = true;
            }
            // if image is a short filename (no slash and not an absolute URL), prefix with assets path
            else if (img && !img.includes('/') && !img.startsWith('http')) {
                a.image = './assets/images/' + img;
                changed = true;
            }
            // if image is empty, set to a placeholder
            if (!img) { a.image = 'https://picsum.photos/600/360?random=' + (a.id || Date.now()); changed = true; }
            // ensure category exists to avoid rendering literal 'undefined'
            if (!a.hasOwnProperty('category') || a.category == null) { a.category = ''; changed = true; }
            return a;
        });
        if (changed) localStorage.setItem('articles', JSON.stringify(fixed));
    }
} catch (e) { /* ignore normalization errors */ }

export const getUsers = () => JSON.parse(localStorage.getItem('users') || '[]');
export const getEntries = () => JSON.parse(localStorage.getItem('entries') || '[]');
export const getArticles = () => JSON.parse(localStorage.getItem('articles') || '[]');

export const setUsers = (arr) => localStorage.setItem('users', JSON.stringify(arr));
export const setEntries = (arr) => localStorage.setItem('entries', JSON.stringify(arr));
export const setArticles = (arr) => localStorage.setItem('articles', JSON.stringify(arr));
