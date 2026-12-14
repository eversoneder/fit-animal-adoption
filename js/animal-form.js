import { authService } from "./auth.js";
import { animalService } from "./animals.js";
import { confirmDialog } from "./confirm.js";
import { clearErrors, clearErrorOnEdit, showFieldError, showFormMessage } from "./form.js";

const form = document.getElementById("animal-form");
const accessMessage = document.getElementById("access-message");
const maxPhotos = 5;
const maxPhotoSize = 5 * 1024 * 1024;
const animalId = new URLSearchParams(window.location.search).get("id");
let loaded = false;
let photos = [];

function fillForm(animal) {
    for (const name of ["name", "species", "breed", "age_group", "size", "description", "status"]) {
        form.elements[name].value = animal[name];
    }
}

function createPhotoItem(photo, index) {
    const item = document.createElement("div");
    item.className = "photo-item";

    const image = document.createElement("img");
    image.src = photo.url;
    image.alt = `Photo ${index + 1}`;
    item.append(image);

    if (index === 0) {
        const cover = document.createElement("span");
        cover.className = "cover-label";
        cover.textContent = "Cover photo";
        item.append(cover);
    } else {
        const makeCover = document.createElement("button");
        makeCover.type = "button";
        makeCover.className = "secondary small";
        makeCover.textContent = "Make cover";
        makeCover.addEventListener("click", () => {
            photos.unshift(...photos.splice(index, 1));
            showPhotos();
        });
        item.append(makeCover);
    }

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "danger small";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
        photos.splice(index, 1);
        showPhotos();
    });
    item.append(remove);
    return item;
}

function showPhotos() {
    document.getElementById("photo-list").replaceChildren(...photos.map(createPhotoItem));
    document.getElementById("current-photos").hidden = photos.length === 0;
}

form.elements.photos.addEventListener("change", (event) => {
    const input = event.target;
    const chosen = [...input.files];
    input.value = "";

    if (chosen.some((file) => !["image/jpeg", "image/png"].includes(file.type) || file.size > maxPhotoSize)) {
        showFieldError(input, "Each photo must be a JPG or PNG under 5 MB.");
    } else if (photos.length + chosen.length > maxPhotos) {
        showFieldError(input, "An animal can have up to 5 photos in total.");
    } else {
        photos.push(...chosen.map((file) => ({ file, url: URL.createObjectURL(file) })));
        showPhotos();
    }
});

async function startEditing() {
    document.getElementById("form-title").textContent = "Edit an animal";
    document.getElementById("save-button").textContent = "Save changes";

    try {
        const animal = await animalService.getById(animalId);
        if (animal) {
            fillForm(animal);
            const urls = await animalService.getPhotoUrls(animal.photo_paths);
            photos = animal.photo_paths.map((path, index) => ({ path, url: urls[index] }));
            showPhotos();
        } else {
            form.hidden = true;
            accessMessage.textContent = "This animal wasn't found.";
        }
    } catch (error) {
        showFormMessage(form, "The animal couldn't be loaded, please try again.");
    }
}

authService.onChange((user) => {
    const allowed = Boolean(user && user.isStaff);
    form.hidden = !allowed;
    accessMessage.textContent = allowed ? "" : "You don't have access to this page.";
    if (allowed && animalId && !loaded) {
        loaded = true;
        startEditing();
    }
});

function isValid() {
    const fields = form.elements;
    const required = ["name", "species", "age_group", "size", "description"];
    let valid = true;

    for (const field of required) {
        if (fields[field].value.trim() === "") {
            showFieldError(fields[field], "Fill in this field.");
            valid = false;
        }
    }
    return valid;
}

clearErrorOnEdit(form);

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearErrors(form);
    if (!isValid()) {
        return;
    }

    const fields = form.elements;
    const button = document.getElementById("save-button");
    button.disabled = true;
    try {
        const animal = {
            name: fields.name.value.trim(),
            species: fields.species.value,
            breed: fields.breed.value.trim(),
            age_group: fields.age_group.value,
            size: fields.size.value,
            description: fields.description.value.trim(),
            status: fields.status.value
        };

        if (animalId) {
            await animalService.update(animalId, animal, photos);
        } else {
            await animalService.add(animal, photos);
        }
        window.location.href = "manage-animals.html";
    } catch (error) {
        showFormMessage(form, "The animal wasn't saved, check your connection and try again.");
        button.disabled = false;
    }
});

document.getElementById("cancel-button").addEventListener("click", async () => {
    const sure = await confirmDialog(
        animalId
            ? "Cancel editing this animal? Your changes will be lost."
            : "Cancel adding this animal? The information you entered will be lost.",
        "Yes, cancel",
        "No, keep editing"
    );
    if (sure) {
        window.location.href = "manage-animals.html";
    }
});
