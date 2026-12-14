import { authService } from "./auth.js";
import { addPasswordToggle, clearErrors, clearErrorOnEdit, showFieldError, showFormMessage } from "./form.js";
import { returnPage } from "./redirect.js";
import { namePattern, emailPattern } from "./validate.js";

const form = document.getElementById("register-form");

addPasswordToggle(form.elements.password);
document.getElementById("login-link").search = window.location.search;

function isValid() {
    const fields = form.elements;
    let valid = true;

    if (!namePattern.test(fields.first_name.value.trim())) {
        showFieldError(fields.first_name, "Enter your first name.");
        valid = false;
    }
    if (!namePattern.test(fields.last_name.value.trim())) {
        showFieldError(fields.last_name, "Enter your last name.");
        valid = false;
    }
    if (!emailPattern.test(fields.email.value.trim())) {
        showFieldError(fields.email, "Enter a valid email address.");
        valid = false;
    }
    if (fields.password.value.length < 6) {
        showFieldError(fields.password, "Use at least 6 characters.");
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
    const button = form.querySelector("button");
    button.disabled = true;
    try {
        await authService.register(
            fields.first_name.value.trim(),
            fields.last_name.value.trim(),
            fields.email.value.trim(),
            fields.password.value
        );
        window.location.href = returnPage();
    } catch (error) {
        showFormMessage(form, authService.errorMessage(error));
        button.disabled = false;
    }
});
