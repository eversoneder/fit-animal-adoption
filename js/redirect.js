export function pageWithReturn(page) {
    const current = window.location.pathname.split("/").pop() + window.location.search;
    return `${page}?next=${encodeURIComponent(current)}`;
}

export function returnPage() {
    const next = new URLSearchParams(window.location.search).get("next");
    return next && /^[a-z-]+\.html(\?[\w=&%.-]*)?$/i.test(next) ? next : "index.html";
}
