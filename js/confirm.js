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

        yes.addEventListener("click", () => dialog.close("yes"));
        no.addEventListener("click", () => dialog.close("no"));
        dialog.addEventListener("close", () => {
            dialog.remove();
            resolve(dialog.returnValue === "yes");
        });

        dialog.showModal();
    });
}
