import { animalService } from "./animals.js";
import { createCarousel } from "./carousel.js";
import { openLightbox } from "./lightbox.js";
import { animalFacts } from "./format.js";

const list = document.getElementById("animal-list");
const message = document.getElementById("animal-message");

async function createCard(animal) {
    const card = document.createElement("article");
    card.className = "animal-card";

    if (animal.photo_paths.length > 0) {
        const urls = await animalService.getPhotoUrls(animal.photo_paths);
        card.append(createCarousel(urls, animal.name, {
            onImageClick: (index) => openLightbox(urls, index, animal.name)
        }));
    }

    const details = document.createElement("div");
    details.className = "details";

    const name = document.createElement("h2");
    name.textContent = animal.name;

    const facts = document.createElement("p");
    facts.className = "facts";
    facts.textContent = animalFacts(animal);

    const description = document.createElement("p");
    description.textContent = animal.description;

    const link = document.createElement("a");
    link.className = "button small";
    link.href = `animal.html?id=${animal.id}`;
    link.textContent = "View and adopt";

    details.append(name, facts, description, link);
    card.append(details);
    return card;
}

async function showAnimals() {
    message.textContent = "Loading animals...";
    try {
        const animals = await animalService.getAvailable();
        if (animals.length === 0) {
            message.textContent = "No animals are available right now.";
            return;
        }
        message.textContent = "";
        const cards = await Promise.all(animals.map(createCard));
        list.append(...cards);
    } catch (error) {
        message.textContent = "The animals couldn't be loaded, please try again.";
    }
}

showAnimals();
