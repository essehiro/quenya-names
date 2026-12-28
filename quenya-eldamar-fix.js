(function () {
    const key = "quenya-tengwar-classical";
    const mode = Glaemscribe.resource_manager.raw_modes[key];

    if (!mode) {
        console.error("Classical Quenya mode not found.");
        return;
    }

    Glaemscribe.resource_manager.raw_modes[key] = mode
        .replace(
            "\\charset  tengwar_ds_sindarin true",
            "\\charset  tengwar_ds_sindarin false"
        )
        .replace(
            "\\charset  tengwar_ds_eldamar  false",
            "\\charset  tengwar_ds_eldamar  true"
        );

    console.log("Essehíro: Eldamar charset selected.");
})();
