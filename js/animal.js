import { animalService } from "./animals.js";
import { createCarousel } from "./carousel.js";
import { openLightbox } from "./lightbox.js";
import { animalFacts } from "./format.js";

const animalId = new URLSearchParams(window.location.search).get("id");
const message = document.getElementById("animal-message");
const detail = document.getElementById("animal-detail");

async function showAnimal() {
    message.textContent = "Loading animal...";
    try {
        const animal = animalId ? await animalService.getById(animalId) : null;
        if (!animal) {
            message.textContent = "This animal wasn't found.";
            return;
        }

        document.title = `${animal.name} - Animal adoption agency`;
        document.getElementById("animal-name").textContent = animal.name;
        document.getElementById("animal-facts").textContent = animalFacts(animal);
        document.getElementById("animal-description").textContent = animal.description;

        if (animal.photo_paths.length > 0) {
            const urls = await animalService.getPhotoUrls(animal.photo_paths);
            document.getElementById("animal-photos").append(createCarousel(urls, animal.name, {
                onImageClick: (index) => openLightbox(urls, index, animal.name)
            }));
        }

        if (animal.status === "available") {
            document.getElementById("apply-link").href = `apply.html?animal=${animal.id}`;
        } else {
            document.getElementById("apply-area").textContent = "This animal isn't available for adoption right now.";
        }

        message.textContent = "";
        detail.hidden = false;
    } catch (error) {
        message.textContent = "The animal couldn't be loaded, please try again.";
    }
}

showAnimal();
