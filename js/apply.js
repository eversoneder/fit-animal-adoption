import { authService } from "./auth.js";
import { animalService } from "./animals.js";
import { applicationService } from "./applications.js";

const animalId = new URLSearchParams(window.location.search).get("animal");
const form = document.getElementById("apply-form");
const message = document.getElementById("apply-message");
let started = false;

function showConditionalFields() {
    document.getElementById("landlord-field").hidden = form.elements.own_or_rent.value !== "Rent";
    document.getElementById("previous-pets-field").hidden = form.elements.had_pets_before.value !== "Yes";
}

async function fillContactDetails(user) {
    const profile = await authService.getProfile(user.uid);
    form.elements.first_name.value = profile ? profile.first_name : "";
    form.elements.last_name.value = profile ? profile.last_name : "";
    form.elements.email.value = user.email;
}

async function start(user) {
    try {
        const animal = animalId ? await animalService.getById(animalId) : null;
        if (!animal) {
            message.textContent = "This animal wasn't found.";
            return;
        }
        document.getElementById("apply-title").textContent = `Apply to adopt ${animal.name}`;

        if (animal.status !== "available") {
            message.textContent = "This animal isn't available for adoption right now.";
            return;
        }
        if (await applicationService.hasOpenApplication(user.uid, animal.id)) {
            message.textContent = "You've already applied for this animal.";
            return;
        }

        await fillContactDetails(user);
        message.textContent = "";
        form.hidden = false;
    } catch (error) {
        message.textContent = "The form couldn't be loaded, please try again.";
    }
}

authService.onChange((user) => {
    if (!user) {
        message.innerHTML = `Please <a href="login.html">log in</a> or <a href="register.html">register</a> to apply.`;
        form.hidden = true;
    } else if (user.isStaff) {
        message.textContent = "Staff accounts can't send applications.";
    } else if (!started) {
        started = true;
        start(user);
    }
});

form.elements.own_or_rent.addEventListener("change", showConditionalFields);
form.elements.had_pets_before.addEventListener("change", showConditionalFields);
