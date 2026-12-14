import { animalService } from "./animals.js";
import { createCarousel } from "./carousel.js";
import { openLightbox } from "./lightbox.js";
import { animalFacts } from "./format.js";

const list = document.getElementById("animal-list");
const message = document.getElementById("animal-message");
const form = document.getElementById("search-form");
let entries = [];

function fillSelect(select, values, anyLabel) {
    const sorted = [...new Set(values.filter(Boolean))].sort();
    select.replaceChildren(new Option(anyLabel, ""), ...sorted.map((value) => new Option(value, value)));
}

function fillBreeds() {
    const species = form.elements.species.value;
    const breeds = entries
        .filter((entry) => !species || entry.animal.species === species)
        .map((entry) => entry.animal.breed);
    fillSelect(form.elements.breed, breeds, "Any breed");
}

function applyFilters() {
    const { species, breed, age_group } = form.elements;
    let shown = 0;
    for (const { animal, card } of entries) {
        const match = (!species.value || animal.species === species.value)
            && (!breed.value || animal.breed === breed.value)
            && (!age_group.value || animal.age_group === age_group.value);
        card.hidden = !match;
        if (match) {
            shown++;
        }
    }
    message.textContent = shown === 0 ? "No animals match these filters." : "";
}

function setupFilters() {
    fillSelect(form.elements.species, entries.map((entry) => entry.animal.species), "Any type");
    fillSelect(form.elements.age_group, entries.map((entry) => entry.animal.age_group), "Any age");
    fillBreeds();
    form.hidden = false;
}

form.elements.species.addEventListener("change", () => {
    fillBreeds();
    applyFilters();
});
form.addEventListener("change", applyFilters);
form.addEventListener("submit", (event) => {
    event.preventDefault();
    applyFilters();
});
document.getElementById("clear-filters").addEventListener("click", () => {
    form.reset();
    fillBreeds();
    applyFilters();
});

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
        entries = animals.map((animal, index) => ({ animal, card: cards[index] }));
        list.append(...cards);
        setupFilters();
    } catch (error) {
        message.textContent = "The animals couldn't be loaded, please try again.";
    }
}

showAnimals();
