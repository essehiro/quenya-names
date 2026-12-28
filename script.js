let namesData = [];

async function loadNames() {
    if (namesData.length > 0) {
        return namesData;
    }

    const response = await fetch("names.json");
    const data = await response.json();

    namesData = data.names;
    return namesData;
}


// HTML SAFETY
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// SOURCE DISPLAY
function renderSources(sources, heading = "Sources") {
    if (!Array.isArray(sources) || sources.length === 0) {
        return "";
    }

    const validSources = sources.map(source => {
        if (typeof source === "string") {
            return { title: source, url: source };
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

    if (validSources.length === 0) {
        return "";
    }

    return `
        <div class="source-list">
            <strong>${escapeHTML(heading)}:</strong>
            <ul>
                ${validSources.map(source => `
                    <li>
                        <a href="${escapeHTML(source.url)}"
                           target="_blank"
                           rel="noopener noreferrer">
                            ${escapeHTML(source.title || source.url)}
                        </a>
                    </li>
                `).join("")}
            </ul>
        </div>
    `;
}


// AUTOCOMPLETE
document.getElementById("nameInput").addEventListener("input", async function () {
    const input = this.value.trim().toLowerCase();
    const suggestionsDiv = document.getElementById("suggestions");

    suggestionsDiv.innerHTML = "";

    if (!input) {
        return;
    }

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


// SEARCH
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
                <h2>${escapeHTML(result.name)}</h2>

                <p><strong>Origin:</strong> ${escapeHTML(result.origin)}</p>

                <p><strong>Original meaning:</strong>
                    ${escapeHTML(result.originalMeaning)}
                </p>

                ${renderSources(result.sources, "Name sources")}

                <h3>Quenya equivalents</h3>

                ${(result.equivalents || []).map(equivalent => `
                    <h4>${escapeHTML(equivalent.name)}</h4>

                    <p><em>${escapeHTML(equivalent.interpretation)}</em></p>

                    <ul>
                        ${(equivalent.components || []).map(component => `
                            <li>
                                <strong>
                                    ${escapeHTML(component.language)}
                                    ${escapeHTML(component.form)}
                                </strong>
                                [${escapeHTML(component.partOfSpeech)};
                                ${escapeHTML(component.meaning)}]

                                ${renderSources(component.sources, "Component source")}
                            </li>
                        `).join("")}
                    </ul>

                    ${equivalent.notes ? `
                        <p><strong>Note:</strong>
                            ${escapeHTML(equivalent.notes)}
                        </p>
                    ` : ""}

                    ${renderSources(equivalent.sources, "Equivalent sources")}

                `).join("")}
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



// GOOGLE FORMS SUBMISSION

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
