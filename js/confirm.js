export function confirmDialog(message, yesLabel, noLabel) {
    return new Promise((resolve) => {
        const dialog = document.createElement("dialog");

        const text = document.createElement("p");
        text.textContent = message;

        const yes = document.createElement("button");
        yes.type = "button";
        yes.className = "danger";
        yes.textContent = yesLabel;

        const no = document.createElement("button");
        no.type = "button";
        no.className = "secondary";
        no.textContent = noLabel;
        no.autofocus = true;

        const actions = document.createElement("div");
        actions.className = "form-actions";
        actions.append(yes, no);

        dialog.append(text, actions);
        document.body.append(dialog);

        let answered = false;
        function answer(value) {
            if (answered) {
                return;
            }
            answered = true;
            dialog.close();
            dialog.remove();
            resolve(value);
        }

        yes.addEventListener("click", () => answer(true));
        no.addEventListener("click", () => answer(false));
        dialog.addEventListener("close", () => answer(false));

        dialog.showModal();
    });
}
