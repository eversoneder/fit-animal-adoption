export function animalFacts(animal) {
    return [animal.species, animal.breed, animal.age_group, animal.size]
        .filter(Boolean)
        .join(" · ");
}

export function statusLabel(status) {
    return status.charAt(0).toUpperCase() + status.slice(1);
}

export function formatDate(timestamp) {
    return timestamp.toDate().toLocaleDateString("en-IE");
}

export function formatDateTime(timestamp) {
    const date = timestamp.toDate();
    const time = date.toLocaleTimeString("en-IE", { hour: "2-digit", minute: "2-digit" });
    return `${date.toLocaleDateString("en-IE")} at ${time}`;
}
