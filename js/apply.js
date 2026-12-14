import { authService } from "./auth.js";
import { animalService } from "./animals.js";
import { applicationService } from "./applications.js";
import { pageWithReturn } from "./redirect.js";
import { clearErrors, clearErrorOnEdit, showFieldError, showFormMessage } from "./form.js";
import { namePattern, emailPattern, phonePattern } from "./validate.js";

const animalId = new URLSearchParams(window.location.search).get("animal");
const form = document.getElementById("apply-form");
const message = document.getElementById("apply-message");
const choiceFields = ["residence_type", "own_or_rent", "has_yard", "had_pets_before", "hours_alone", "activity_level", "committed_to_care"];
const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
const maxFileSize = 5 * 1024 * 1024;
let started = false;
let currentUser = null;
let currentAnimal = null;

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
        currentAnimal = animal;
        currentUser = user;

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

function collectAnswers() {
    const fields = form.elements;
    const renting = fields.own_or_rent.value === "Rent";
    const hadPets = fields.had_pets_before.value === "Yes";

    return {
        first_name: fields.first_name.value.trim(),
        last_name: fields.last_name.value.trim(),
        mobile: fields.mobile.value.trim(),
        landline: fields.landline.value.trim(),
        email: fields.email.value.trim(),
        home_address: fields.home_address.value.trim(),
        residence_type: fields.residence_type.value,
        own_or_rent: fields.own_or_rent.value,
        landlord_permission: renting ? fields.landlord_permission.value : "",
        has_yard: fields.has_yard.value,
        had_pets_before: fields.had_pets_before.value,
        previous_pets_details: hadPets ? fields.previous_pets_details.value.trim() : "",
        hours_alone: fields.hours_alone.value,
        activity_level: fields.activity_level.value,
        committed_to_care: fields.committed_to_care.value,
        motivation: fields.motivation.value.trim(),
        additional_info: fields.additional_info.value.trim()
    };
}

authService.onChange((user) => {
    if (!user) {
        message.innerHTML = `Please <a href="${pageWithReturn("login.html")}">log in</a>
            or <a href="${pageWithReturn("register.html")}">register</a> to apply.`;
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

clearErrorOnEdit(form);

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearErrors(form);
    if (!isValid()) {
        form.querySelector(".error").scrollIntoView({ block: "center" });
        return;
    }

    const fields = form.elements;
    const button = document.getElementById("send-button");
    button.disabled = true;
    const progress = document.getElementById("upload-progress");
    progress.textContent = "Sending your application...";
    try {
        const reference = await applicationService.submit(
            currentUser.uid,
            currentAnimal,
            collectAnswers(),
            [
                { docType: "id", file: fields.id_file.files[0] },
                { docType: "proof_of_address", file: fields.address_file.files[0] }
            ],
            (percent) => { progress.textContent = `Uploading your documents... ${percent}%`; }
        );
        form.hidden = true;
        document.getElementById("reference").textContent = reference;
        document.getElementById("confirmation").hidden = false;
    } catch (error) {
        progress.textContent = "";
        showFormMessage(form, "Your application wasn't sent. Nothing has been saved, please try again.");
        button.disabled = false;
    }
});
