import { authService } from "./auth.js";
import { animalService } from "./animals.js";
import { confirmDialog } from "./confirm.js";
import { clearErrors, showFieldError, showFormMessage } from "./form.js";

const form = document.getElementById("animal-form");
const accessMessage = document.getElementById("access-message");
const maxPhotos = 5;
const maxPhotoSize = 5 * 1024 * 1024;

authService.onChange((user) => {
    const allowed = Boolean(user && user.isStaff);
    form.hidden = !allowed;
    accessMessage.textContent = allowed ? "" : "You don't have access to this page.";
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
    const button = form.querySelector("button");
    button.disabled = true;
    try {
        await animalService.add({
            name: fields.name.value.trim(),
            species: fields.species.value,
            breed: fields.breed.value.trim(),
            age_group: fields.age_group.value,
            size: fields.size.value,
            description: fields.description.value.trim(),
            status: fields.status.value
        }, [...fields.photos.files]);
        window.location.href = "index.html";
    } catch (error) {
        showFormMessage(form, "The animal wasn't saved, check your connection and try again.");
        button.disabled = false;
    }
});

document.getElementById("cancel-button").addEventListener("click", async () => {
    const sure = await confirmDialog(
        "Cancel adding this animal? The information you entered will be lost.",
        "Yes, cancel",
        "No, keep editing"
    );
    if (sure) {
        window.location.href = "index.html";
    }
});
