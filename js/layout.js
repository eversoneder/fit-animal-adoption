export function renderLayout() {
    document.getElementById("site-header").innerHTML = `
        <div class="container header-inner">
            <a class="brand" href="index.html">Animal adoption agency</a>
            <nav>
                <a href="index.html">Animals</a>
            </nav>
        </div>`;

    document.getElementById("site-footer").innerHTML = `
        <div class="container">
            <p>&copy; ${new Date().getFullYear()} Animal adoption agency</p>
        </div>`;
}
