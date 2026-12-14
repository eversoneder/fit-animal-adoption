import { createCarousel } from "./carousel.js";

export function openLightbox(urls, startIndex, altText) {
    const dialog = document.createElement("dialog");
    dialog.className = "lightbox";

    const carousel = createCarousel(urls, altText, { startIndex });

    function closeLightbox() {
        dialog.close();
        dialog.remove();
    }

    const close = document.createElement("button");
    close.type = "button";
    close.className = "lightbox-close";
    close.setAttribute("aria-label", "Close");
    close.textContent = "\u00D7";
    close.addEventListener("click", closeLightbox);

    dialog.append(carousel, close);
    document.body.append(dialog);

    dialog.addEventListener("click", (event) => {
        if (event.target === dialog || event.target === carousel) {
            closeLightbox();
        }
    });
    dialog.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") {
            carousel.querySelector(".left")?.click();
        }
        if (event.key === "ArrowRight") {
            carousel.querySelector(".right")?.click();
        }
    });
    dialog.addEventListener("close", () => dialog.remove());

    dialog.showModal();
}
