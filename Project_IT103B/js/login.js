import { getUsers } from './data_base.js';

document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("loginForm");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const passwordGroup = document.getElementById("passwordGroup");

    if (!loginForm || !emailInput || !passwordInput || !passwordGroup) return;

    // data_base.js now seeds localStorage on import; use getUsers() below

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const showError = (message) => {
        clearError();
        const errorElement = document.createElement("small");
        errorElement.className = "error-message";
        errorElement.style.cssText = "display:block; color:#ff4d4f; font-size:12px; margin-top:8px; text-align:left;";
        errorElement.textContent = message;
        passwordGroup.appendChild(errorElement);
    };

    const clearError = () => {
        const oldError = passwordGroup.querySelector(".error-message");
        if (oldError) oldError.remove();
    };

    [emailInput, passwordInput].forEach(input => {
        input.addEventListener("input", clearError);
    });

    loginForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const email = (emailInput.value || "").trim().toLowerCase();
        const password = (passwordInput.value || "").trim();

        if (!email || !password) {
            showError("Email và mật khẩu không được để trống.");
            return;
        }

        if (!emailPattern.test(email)) {
            showError("Email không đúng định dạng.");
            return;
        }

        // Lấy danh sách users (sử dụng helper từ data_base.js)
        let users = getUsers() || [];
        // defensive: if stored value is a single object (not array), normalize to array
        if (!Array.isArray(users) && users && typeof users === 'object') users = [users];

        // So sánh email không phân biệt hoa thường — guard in case users is malformed
        let matchedUser = null;
        try {
            matchedUser = (users || []).find(u => String((u && u.email) || '').toLowerCase() === email && String((u && u.password) || '') === password);
        } catch (err) {
            console.error('Error while matching user during login', err, users);
            showError('Lỗi hệ thống khi đăng nhập. Vui lòng thử lại.');
            return;
        }

        if (!matchedUser) {
            showError("Email hoặc mật khẩu không đúng.");
            return;
        }

        // Blocked users cannot login
        if (matchedUser.status === 'blocked') {
            showError('Tài khoản đã bị chặn. Liên hệ quản trị viên.');
            return;
        }

        // Lưu thông tin phiên đăng nhập (gọn)
        const sessionUser = { id: matchedUser.id, email: matchedUser.email, firstname: matchedUser.firstname, lastname: matchedUser.lastname, role: matchedUser.role || 'user' };
        localStorage.setItem("currentUser", JSON.stringify(sessionUser));

        // Redirect based on role
        if (sessionUser.role === "admin") {
            window.location.href = "../pages/user_manager.html";
        } else {
            // regular users -> go to main index and show their posts after login
            try { localStorage.setItem('showMyPostsAfterLogin', '1'); } catch (e) {}
            window.location.href = "../index.html";
        }
    });
});