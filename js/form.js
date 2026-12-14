export function clearErrors(form) {
    form.querySelectorAll(".error").forEach((el) => el.remove());
    form.querySelector(".form-message").textContent = "";
}

export function showFieldError(input, message) {
    const error = document.createElement("p");
    error.className = "error";
    error.textContent = message;
    const anchor = input.closest(".password-field") || input;
    anchor.after(error);
}

export function clearErrorOnEdit(form) {
    form.addEventListener("input", (event) => {
        const anchor = event.target.closest(".password-field") || event.target;
        const next = anchor.nextElementSibling;
        if (next && next.classList.contains("error")) {
            next.remove();
        }
    });
}

export function showFormMessage(form, message) {
    form.querySelector(".form-message").textContent = message;
}

const eyeIcon = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>`;
const eyeOffIcon = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.9 17.9A10.9 10.9 0 0 1 12 19C5 19 1 12 1 12a18.5 18.5 0 0 1 5.1-5.9M9.9 4.2A10.9 10.9 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22"/></svg>`;

export function addPasswordToggle(input) {
    const wrapper = document.createElement("div");
    wrapper.className = "password-field";
    input.before(wrapper);
    wrapper.append(input);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "toggle-password";
    button.setAttribute("aria-label", "Show password");
    button.innerHTML = eyeIcon;
    wrapper.append(button);

    button.addEventListener("click", () => {
        const hidden = input.type === "password";
        input.type = hidden ? "text" : "password";
        button.innerHTML = hidden ? eyeOffIcon : eyeIcon;
        button.setAttribute("aria-label", hidden ? "Hide password" : "Show password");
    });
}
