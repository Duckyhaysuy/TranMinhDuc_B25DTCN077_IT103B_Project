document.addEventListener("DOMContentLoaded", () => {
    const formBox = document.querySelector(".form-box");
    const signupBtn = formBox.querySelector("button");
    const inputs = formBox.querySelectorAll("input");
    
    // Ánh xạ input theo thứ tự trong HTML của bạn
    const firstNameInput = inputs[0];
    const lastNameInput = inputs[1];
    const emailInput = inputs[2];
    const passwordInput = inputs[3];
    const confirmInput = inputs[4];

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const showError = (input, message) => {
        const wrapper = input.parentElement; 
        let errorElement = wrapper.querySelector(".error-message");
        if (!errorElement) {
            errorElement = document.createElement("small");
            errorElement.className = "error-message";
            // Chỉ định dạng chữ đỏ, không đụng vào border của input
            errorElement.style.cssText = "display:block; color:red; font-size:11px; margin-top:2px; text-align:left;";
            wrapper.appendChild(errorElement);
        }
        errorElement.textContent = message;
    };

    const clearError = (input) => {
        const wrapper = input.parentElement;
        const errorElement = wrapper.querySelector(".error-message");
        if (errorElement) errorElement.remove();
    };

    inputs.forEach(input => {
        input.addEventListener("input", () => clearError(input));
    });

    signupBtn.addEventListener("click", (event) => {
        event.preventDefault();
        let isValid = true;

        inputs.forEach(input => clearError(input));

        if (!firstNameInput.value.trim()) { showError(firstNameInput, "Họ không được để trống"); isValid = false; }
        if (!lastNameInput.value.trim()) { showError(lastNameInput, "Tên không được để trống"); isValid = false; }
        if (!emailPattern.test(emailInput.value.trim())) { showError(emailInput, "Email không đúng định dạng"); isValid = false; }
        if (passwordInput.value.length < 6) { showError(passwordInput, "Mật khẩu tối thiểu 6 ký tự"); isValid = false; }
        if (confirmInput.value !== passwordInput.value || !confirmInput.value) { 
            showError(confirmInput, "Mật khẩu xác nhận không khớp"); 
            isValid = false; 
        }

        if (!isValid) return;

        const users = JSON.parse(localStorage.getItem("users")) || [];
        if (users.some(u => u.email === emailInput.value.trim())) {
            showNotification("Email này đã được đăng ký!", 'error');
            return;
        }

        const newUser = {
            id: Date.now(),
            firstname: firstNameInput.value.trim(),
            lastname: lastNameInput.value.trim(),
            email: emailInput.value.trim(),
            password: passwordInput.value.trim(),
            role: 'user',
            status: 'active'
        };

        users.push(newUser);
        localStorage.setItem("users", JSON.stringify(users));
        
        showNotification("Đăng ký thành công!", 'success');
        setTimeout(() => { window.location.href = "login.html"; }, 900);
    });
});