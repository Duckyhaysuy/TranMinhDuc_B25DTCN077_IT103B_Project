const tableBody = document.getElementById("tableBody");
const userCountEl = document.getElementById("userCount");
const searchInput = document.getElementById("searchInput");

let users = JSON.parse(localStorage.getItem("users")) || [];

// pagination
let currentPage = 1;
const perPage = 3;

// search
let keyword = "";

// render
function renderUsers() {
    let filtered = users.filter(u =>
        (u.firstname + " " + u.lastname)
            .toLowerCase()
            .includes(keyword.toLowerCase())
    );

    const start = (currentPage - 1) * perPage;
    const paginated = filtered.slice(start, start + perPage);

    tableBody.innerHTML = "";

    userCountEl.textContent = `${filtered.length} users`;

    paginated.forEach(user => {
        const statusLabel = user.status === 'blocked' ? 'không hoạt động' : 'hoạt động';
        const statusClass = user.status === 'blocked' ? 'status-blocked' : 'status-active';

        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td>
                <div class="user">
                    <img src="https://i.pravatar.cc/40?u=${user.email}" />
                    <div>
                        <p>${user.firstname} ${user.lastname}</p>
                        <span>@${user.email.split("@")[0]}</span>
                    </div>
                </div>
            </td>

            <td class="${statusClass}">${statusLabel}</td>

            <td>${user.email}</td>

            <td>
                <button class="block" onclick="blockUser(${user.id})">block</button>
                <button class="unblock" onclick="unblockUser(${user.id})">unblock</button>
            </td>
        `;

        tableBody.appendChild(tr);
    });

    renderPagination(filtered.length);
}

// pagination render
function renderPagination(total) {
    const totalPages = Math.ceil(total / perPage);
    const pagesContainer = document.getElementById("pages");
    pagesContainer.innerHTML = "";

    for (let i = 1; i <= totalPages; i++) {
        const span = document.createElement("span");
        span.textContent = i;

        if (i === currentPage) {
            span.style.background = "#f5f3ff";
            span.style.color = "#7c3aed";
        }

        span.onclick = () => {
            currentPage = i;
            renderUsers();
        };

        pagesContainer.appendChild(span);
    }
}

// prev next
document.getElementById("prevBtn").onclick = () => {
    if (currentPage > 1) {
        currentPage--;
        renderUsers();
    }
};

document.getElementById("nextBtn").onclick = () => {
    const totalPages = Math.ceil(users.length / perPage);
    if (currentPage < totalPages) {
        currentPage++;
        renderUsers();
    }
};

// search
searchInput.addEventListener("input", (e) => {
    keyword = e.target.value;
    currentPage = 1;
    renderUsers();
});

// actions
window.blockUser = (id) => {
    const u = users.find(x => x.id === id);
    if (!u) return;

    u.status = "blocked";
    localStorage.setItem("users", JSON.stringify(users));
    renderUsers();
};

window.unblockUser = (id) => {
    const u = users.find(x => x.id === id);
    if (!u) return;

    u.status = "active";
    localStorage.setItem("users", JSON.stringify(users));
    renderUsers();
};

// init
renderUsers();

