export function createCarousel(urls, altText, { startIndex = 0, onImageClick } = {}) {
    const carousel = document.createElement("div");
    carousel.className = "carousel";

    const image = document.createElement("img");
    image.alt = altText;
    carousel.append(image);

    let current = 0;
    const counter = document.createElement("span");
    counter.className = "carousel-counter";

    function show(index) {
        current = (index + urls.length) % urls.length;
        image.src = urls[current];
        counter.textContent = `${current + 1} / ${urls.length}`;
    }

    function addButton(label, text, side, step) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `carousel-button ${side}`;
        button.setAttribute("aria-label", label);
        button.textContent = text;
        button.addEventListener("click", () => show(current + step));
        carousel.append(button);
    }

    if (urls.length > 1) {
        addButton("Previous photo", "‹", "left", -1);
        addButton("Next photo", "›", "right", 1);
        carousel.append(counter);
    }

    if (onImageClick) {
        image.classList.add("zoomable");
        image.addEventListener("click", () => onImageClick(current));
    }

    show(startIndex);
    return carousel;
}
