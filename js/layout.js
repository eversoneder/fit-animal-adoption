import { authService } from "./auth.js";

function renderNav(user) {
    const nav = document.getElementById("site-nav");
    nav.innerHTML = `<a href="index.html">Animals</a>`;

    if (!user) {
        nav.insertAdjacentHTML("beforeend", `
            <a href="login.html">Log in</a>
            <a href="register.html">Register</a>`);
        return;
    }

    const name = document.createElement("span");
    name.textContent = user.isStaff ? `${user.name} (staff)` : user.name;

    const logout = document.createElement("a");
    logout.href = "#";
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
            <nav id="site-nav"></nav>
        </div>`;

    document.getElementById("site-footer").innerHTML = `
        <div class="container">
            <p>&copy; ${new Date().getFullYear()} Animal adoption agency</p>
        </div>`;

    renderNav(null);
    authService.onChange(renderNav);
}
