import { authService } from "./auth.js";

function renderNav(user) {
    const nav = document.getElementById("site-nav");
    nav.innerHTML = `<a href="index.html">Animals</a>`;

    if (!user) {
        nav.insertAdjacentHTML("beforeend", `
            <a class="nav-register" href="register.html">Register</a>
            <a class="nav-login" href="login.html">Log in</a>`);
        return;
    }

    const name = document.createElement("span");
    name.textContent = user.isStaff ? `${user.name} (staff)` : user.name;

    const logout = document.createElement("a");
    logout.href = "#";
    logout.className = "nav-login";
    logout.textContent = "Log out";
    logout.addEventListener("click", async (event) => {
        event.preventDefault();
        await authService.logout();
        window.location.href = "index.html";
    });

    if (user.isStaff) {
        nav.insertAdjacentHTML("beforeend", `<a href="manage-animals.html">Manage animals</a>
            <a href="manage-applications.html">Applications</a>`);
    } else {
        nav.insertAdjacentHTML("beforeend", `<a href="my-applications.html">My applications</a>`);
    }

    nav.append(name, logout);
}

export function renderLayout() {
    document.getElementById("site-header").innerHTML = `
        <div class="container header-inner">
            <a class="brand" href="index.html">
                <img src="img/paw-orange.png" alt="" width="40" height="40">
                <span>Animal<br>Adoption<br>Agency</span>
            </a>
            <button type="button" class="menu-toggle" aria-label="Menu" aria-expanded="false" aria-controls="site-nav">
                <span></span><span></span><span></span>
            </button>
            <nav id="site-nav"></nav>
        </div>`;

    const toggle = document.querySelector(".menu-toggle");
    toggle.addEventListener("click", () => {
        const open = document.getElementById("site-header").classList.toggle("open");
        toggle.setAttribute("aria-expanded", open);
    });

    document.getElementById("site-footer").innerHTML = `
        <div class="container">
            <p>&copy; ${new Date().getFullYear()} Animal adoption agency</p>
        </div>`;

    renderNav(null);
    authService.onChange(renderNav);
}
