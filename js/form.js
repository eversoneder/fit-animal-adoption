export function clearErrors(form) {
    form.querySelectorAll(".error").forEach((el) => el.remove());
    form.querySelector(".form-message").textContent = "";
}

export function showFieldError(input, message) {
    const error = document.createElement("p");
    error.className = "error";
    error.textContent = message;
    input.after(error);
}

export function showFormMessage(form, message) {
    form.querySelector(".form-message").textContent = message;
}
