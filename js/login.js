import { authService } from "./auth.js";
import { addPasswordToggle, clearErrors, showFieldError, showFormMessage } from "./form.js";

const form = document.getElementById("login-form");
const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

addPasswordToggle(form.elements.password);

function isValid() {
    const fields = form.elements;
    let valid = true;

    if (!emailPattern.test(fields.email.value.trim())) {
        showFieldError(fields.email, "Enter a valid email address.");
        valid = false;
    }
    if (fields.password.value === "") {
        showFieldError(fields.password, "Enter your password.");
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
        await authService.login(fields.email.value.trim(), fields.password.value);
        window.location.href = "index.html";
    } catch (error) {
        showFormMessage(form, authService.errorMessage(error));
        button.disabled = false;
    }
});
