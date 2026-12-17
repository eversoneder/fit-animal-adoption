const colours = ["#f0a000", "#e63946", "#2a9d8f", "#457b9d", "#8e44ad", "#f4d35e"];

export function showConfetti(container, count = 130) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    const layer = document.createElement("div");
    layer.className = "confetti";
    layer.setAttribute("aria-hidden", "true");

    for (let i = 0; i < count; i++) {
        const side = 6 + Math.random() * 6;
        const piece = document.createElement("span");
        piece.className = "confetti-piece";
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.width = `${side}px`;
        piece.style.height = `${i % 2 === 0 ? side : side * 1.8}px`;
        piece.style.background = colours[i % colours.length];
        piece.style.setProperty("--drift", `${Math.round(Math.random() * 80 - 40)}px`);
        piece.style.setProperty("--spin", `${Math.round(Math.random() * 720 - 360)}deg`);
        piece.style.animationDuration = `${2.5 + Math.random() * 1.5}s`;
        piece.style.animationDelay = `${Math.random() ** 1.5 * 6}s`;
        layer.append(piece);
    }

    container.append(layer);
    setTimeout(() => layer.remove(), 10500);
}
