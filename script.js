let namesData = [];


// ========================================
// TENGWAR INITIALISATION
// ========================================

let quenyaMode = null;
let eldamarCharset = null;

function initialiseTengwar() {
    try {
        if (typeof Glaemscribe === "undefined") {
            throw new Error("Glæmscribe engine was not loaded.");
        }

        const manager = Glaemscribe.resource_manager;

        // Load the included modes and character sets.
        manager.load_modes();

        // Access the Classical Quenya mode.
        quenyaMode =
            manager.loaded_modes["quenya-tengwar-classical"];

        // Access the Eldamar character set.
        eldamarCharset =
            manager.loaded_charsets["tengwar_ds_eldamar"];

        if (!quenyaMode) {
            throw new Error("Classical Quenya mode could not be loaded.");
        }

        if (!eldamarCharset) {
            throw new Error("Eldamar character set could not be loaded.");
        }

        console.log("Essehíro: Tengwar system initialised.");

    } catch (error) {
        console.error("Tengwar initialisation failed:", error);
    }
}


// Convert a Quenya equivalent into Tengwar.
function transcribeTengwar(text) {
    if (!quenyaMode || !eldamarCharset || !text) {
        return "";
    }

    try {
        const result = quenyaMode.transcribe(text, eldamarCharset);

        if (Array.isArray(result) && result[0] === true) {
            return result[1];
        }

        console.warn("Tengwar transcription failed:", text, result);
        return "";

    } catch (error) {
        console.error("Transcription error:", error);
        return "";
    }
}


// Initialise after the engine, charset and mode have loaded.
initialiseTengwar();


// ========================================
// DATABASE
// ========================================

async function loadNames() {
    if (namesData.length > 0) return namesData;

    const response = await fetch("names.json");

    if (!response.ok) {
        throw new Error("Could not load names.json");
    }

    const data = await response.json();

    namesData = data.names;
    return namesData;
}


// ========================================
// HTML SAFETY
// ========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// ========================================
// SOURCE BUTTONS
// ========================================

function renderSources(sources) {
    if (!Array.isArray(sources) || sources.length === 0) {
        return "";
    }

    const validSources = sources.map(source => {
        if (typeof source === "string") {
            return { title: "Source", url: source };
        }
        return source;
    }).filter(source => {
        if (!source || typeof source !== "object") return false;

        try {
            const url = new URL(source.url);
            return url.protocol === "https:" || url.protocol === "http:";
        } catch {
            return false;
        }
    });

    if (validSources.length === 0) return "";

    return `
        <span class="source-buttons">
            ${validSources.map(source => `
                <a class="source-button"
                   href="${escapeHTML(source.url)}"
                   target="_blank"
                   rel="noopener noreferrer"
                   title="${escapeHTML(source.title || "Open source")}">
                    ${escapeHTML(source.title || "Source")}
                </a>
            `).join("")}
        </span>
    `;
}


// ========================================
// AUTOCOMPLETE
// ========================================

document.getElementById("nameInput").addEventListener("input", async function () {
    const input = this.value.trim().toLowerCase();
    const suggestionsDiv = document.getElementById("suggestions");

    suggestionsDiv.innerHTML = "";

    if (!input) return;

    try {
        const names = await loadNames();

        const matches = names.filter(entry =>
            entry.name.toLowerCase().startsWith(input) ||
            (entry.aliases || []).some(alias =>
                alias.toLowerCase().startsWith(input)
            )
        );

        matches.forEach(entry => {
            const suggestion = document.createElement("div");

            suggestion.className = "suggestion";
            suggestion.textContent = entry.name;

            suggestion.addEventListener("click", function () {
                document.getElementById("nameInput").value = entry.name;
                suggestionsDiv.innerHTML = "";
                findName();
            });

            suggestionsDiv.appendChild(suggestion);
        });

    } catch (error) {
        console.error("Could not load suggestions:", error);
    }
});


// ========================================
// SEARCH
// ========================================

async function findName() {
    const input = document.getElementById("nameInput").value.trim();

    if (!input) {
        alert("Please enter a name!");
        return;
    }

    try {
        const names = await loadNames();

        const result = names.find(entry =>
            entry.name.toLowerCase() === input.toLowerCase() ||
            (entry.aliases || []).some(alias =>
                alias.toLowerCase() === input.toLowerCase()
            )
        );

        const resultDiv = document.getElementById("result");
        document.getElementById("suggestions").innerHTML = "";

        if (result) {
            resultDiv.innerHTML = `
                <div class="result-title-row">
                    <h2>${escapeHTML(result.name)}</h2>
                    ${renderSources(result.sources)}
                </div>

                <p><strong>Origin:</strong> ${escapeHTML(result.origin)}</p>

                <p><strong>Original meaning:</strong>
                    ${escapeHTML(result.originalMeaning)}
                </p>

                <h3>Quenya equivalents</h3>

                ${(result.equivalents || []).map(equivalent => {
                    const tengwar = transcribeTengwar(equivalent.name);

                    return `
                        <div class="equivalent-block">

                            <div class="equivalent-title-row">
                                <h4>${escapeHTML(equivalent.name)}</h4>

                                ${tengwar ? `
                                    <span class="tengwar-display"
                                          role="img"
                                          aria-label="Tengwar transcription">
                                        ${escapeHTML(tengwar)}
                                    </span>
                                ` : ""}

                                ${renderSources(equivalent.sources)}
                            </div>

                            <p>
                                <em>${escapeHTML(equivalent.interpretation)}</em>
                            </p>

                            <ul>
                                ${(equivalent.components || []).map(component => `
                                    <li>
                                        <strong>
                                            ${escapeHTML(component.language)}
                                            ${escapeHTML(component.form)}
                                        </strong>
                                        [${escapeHTML(component.partOfSpeech)};
                                        ${escapeHTML(component.meaning)}]
                                        ${renderSources(component.sources)}
                                    </li>
                                `).join("")}
                            </ul>

                            ${equivalent.notes ? `
                                <p><strong>Note:</strong>
                                    ${escapeHTML(equivalent.notes)}
                                </p>
                            ` : ""}

                        </div>
                    `;
                }).join("")}
            `;

        } else {
            resultDiv.innerHTML =
                "<p>Sorry, that name isn't in our database yet.</p>";
        }

    } catch (error) {
        alert("Something went wrong while loading the database.");
        console.error(error);
    }
}


// ========================================
// GOOGLE FORMS SUBMISSION
// ========================================

const googleFormURL =
    "https://docs.google.com/forms/d/e/1FAIpQLSfO9x5iVDX9MZDmzyrObTdOwK9hq5aEkzemJCQUjCW2D8egkA/formResponse";

async function submitSuggestion(event) {
    event.preventDefault();

    const name = document.getElementById("suggestedName").value.trim();
    const origin = document.getElementById("suggestedOrigin").value.trim();
    const meaning = document.getElementById("suggestedMeaning").value.trim();
    const notes = document.getElementById("suggestedNotes").value.trim();

    const status = document.getElementById("suggestionStatus");
    const button = event.target.querySelector("button[type='submit']");

    if (!name) {
        status.textContent = "Please enter a name.";
        return;
    }

    button.disabled = true;
    status.textContent = "Sending your suggestion...";

    const formData = new URLSearchParams();

    formData.append("entry.1946290750", name);
    formData.append("entry.299572540", origin);
    formData.append("entry.1388857666", meaning);
    formData.append("entry.1605064169", notes);

    try {
        await fetch(googleFormURL, {
            method: "POST",
            mode: "no-cors",
            body: formData
        });

        status.textContent =
            "Your submission was sent! Thank you for helping Essehíro grow.";

        document.getElementById("suggestedName").value = "";
        document.getElementById("suggestedOrigin").value = "";
        document.getElementById("suggestedMeaning").value = "";
        document.getElementById("suggestedNotes").value = "";

    } catch (error) {
        console.error("Submission error:", error);

        status.textContent =
            "Something went wrong. Please try again.";
    }

    button.disabled = false;
}
