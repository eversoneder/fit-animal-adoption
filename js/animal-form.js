import { authService } from "./auth.js";
import { animalService } from "./animals.js";
import { confirmDialog } from "./confirm.js";
import { clearErrors, showFieldError, showFormMessage } from "./form.js";

const form = document.getElementById("animal-form");
const accessMessage = document.getElementById("access-message");
const maxPhotos = 5;
const maxPhotoSize = 5 * 1024 * 1024;
const animalId = new URLSearchParams(window.location.search).get("id");
let loaded = false;

function fillForm(animal) {
    for (const name of ["name", "species", "breed", "age_group", "size", "description", "status"]) {
        form.elements[name].value = animal[name];
    }
}

async function startEditing() {
    document.getElementById("form-title").textContent = "Edit an animal";
    document.getElementById("save-button").textContent = "Save changes";
    form.querySelector('label[for="photos"]').textContent =
        "New photos (optional, up to 5 files, they replace the current ones)";

    try {
        const animal = await animalService.getById(animalId);
        if (animal) {
            fillForm(animal);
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
    if (photos.length > maxPhotos) {
        showFieldError(fields.photos, "Choose up to 5 photos.");
        valid = false;
    } else if (photos.some((photo) => !["image/jpeg", "image/png"].includes(photo.type) || photo.size > maxPhotoSize)) {
        showFieldError(fields.photos, "Each photo must be a JPG or PNG under 5 MB.");
        valid = false;
    }
    return valid;
}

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
