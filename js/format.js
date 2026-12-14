export function animalFacts(animal) {
    return [animal.species, animal.breed, animal.age_group, animal.size]
        .filter(Boolean)
        .join(" · ");
}

export function statusLabel(status) {
    return status.charAt(0).toUpperCase() + status.slice(1);
}
