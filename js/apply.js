import { authService } from "./auth.js";
import { animalService } from "./animals.js";
import { applicationService } from "./applications.js";
import { clearErrors, showFieldError } from "./form.js";
import { namePattern, emailPattern, phonePattern } from "./validate.js";

const animalId = new URLSearchParams(window.location.search).get("animal");
const form = document.getElementById("apply-form");
const message = document.getElementById("apply-message");
const choiceFields = ["residence_type", "own_or_rent", "has_yard", "had_pets_before", "hours_alone", "activity_level", "committed_to_care"];
const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
const maxFileSize = 5 * 1024 * 1024;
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

function isValid() {
    const fields = form.elements;
    let valid = true;

    function check(passed, field, text) {
        if (!passed) {
            showFieldError(fields[field], text);
            valid = false;
        }
    }

    function checkFile(field, missingText) {
        const file = fields[field].files[0];
        if (!file) {
            check(false, field, missingText);
        } else {
            check(allowedTypes.includes(file.type) && file.size <= maxFileSize, field,
                "This file must be a JPG, PNG or PDF under 5 MB.");
        }
    }

    check(namePattern.test(fields.first_name.value.trim()), "first_name", "Enter your first name.");
    check(namePattern.test(fields.last_name.value.trim()), "last_name", "Enter your last name.");
    check(phonePattern.test(fields.mobile.value.trim()), "mobile", "Enter a valid mobile number.");
    check(fields.landline.value.trim() === "" || phonePattern.test(fields.landline.value.trim()),
        "landline", "Enter a valid phone number.");
    check(emailPattern.test(fields.email.value.trim()), "email", "Enter a valid email address.");
    check(fields.home_address.value.trim() !== "", "home_address", "Enter your home address.");

    for (const field of choiceFields) {
        check(fields[field].value !== "", field, "Choose one option.");
    }
    if (fields.own_or_rent.value === "Rent") {
        check(fields.landlord_permission.value !== "", "landlord_permission", "Tell us if your landlord allows pets.");
    }
    if (fields.had_pets_before.value === "Yes") {
        check(fields.previous_pets_details.value.trim() !== "", "previous_pets_details",
            "Add a few details about your previous pets.");
    }

    check(fields.motivation.value.trim() !== "", "motivation", "Tell us why you want to adopt.");
    checkFile("id_file", "Upload your ID.");
    checkFile("address_file", "Upload your proof of address.");
    return valid;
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

form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearErrors(form);
    if (!isValid()) {
        form.querySelector(".error").scrollIntoView({ block: "center" });
    }
});
