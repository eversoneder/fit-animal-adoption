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
let keptPaths = [];

function fillForm(animal) {
    for (const name of ["name", "species", "breed", "age_group", "size", "description", "status"]) {
        form.elements[name].value = animal[name];
    }
}

async function showCurrentPhotos(photoPaths) {
    const urls = await animalService.getPhotoUrls(photoPaths);
    const list = document.getElementById("photo-list");

    photoPaths.forEach((photoPath, index) => {
        const item = document.createElement("div");
        item.className = "photo-item";

        const image = document.createElement("img");
        image.src = urls[index];
        image.alt = `Photo ${index + 1}`;

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "danger small";
        remove.textContent = "Remove";
        remove.addEventListener("click", () => {
            keptPaths = keptPaths.filter((path) => path !== photoPath);
            item.remove();
            document.getElementById("current-photos").hidden = keptPaths.length === 0;
        });

        item.append(image, remove);
        list.append(item);
    });
    document.getElementById("current-photos").hidden = photoPaths.length === 0;
}

async function startEditing() {
    document.getElementById("form-title").textContent = "Edit an animal";
    document.getElementById("save-button").textContent = "Save changes";
    form.querySelector('label[for="photos"]').textContent =
        "Add photos (optional, up to 5 photos in total)";

    try {
        const animal = await animalService.getById(animalId);
        if (animal) {
            fillForm(animal);
            keptPaths = [...animal.photo_paths];
            await showCurrentPhotos(keptPaths);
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

    const photos = [...fields.photos.files];
    if (keptPaths.length + photos.length > maxPhotos) {
        showFieldError(fields.photos, "An animal can have up to 5 photos in total.");
        valid = false;
    } else if (photos.some((photo) => !["image/jpeg", "image/png"].includes(photo.type) || photo.size > maxPhotoSize)) {
        showFieldError(fields.photos, "Each photo must be a JPG or PNG under 5 MB.");
        valid = false;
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
        const photos = [...fields.photos.files];

        if (animalId) {
            await animalService.update(animalId, animal, keptPaths, photos);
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
