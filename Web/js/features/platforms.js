const XSDBPlatforms = {
    badges: [
        ["", "None"],
        ["steam", "Steam"],
        ["epic", "Epic Games"],
        ["battlenet", "Battle.net"],
        ["gamepass", "GamePass", "gamepass"],
        ["gog", "GOG"],
        ["xbox", "Xbox"],
        ["pc", "PC"]
    ],

    normalize(value) {
        const id = String(value || "").trim().toLowerCase();
        return this.badges.some(([badge]) => badge === id) ? id : "";
    },

    image(value) {
        const id = this.normalize(value);
        return id ? `./assets/platforms/${id}.png` : "";
    },

    options(selected = "") {
        const current = this.normalize(selected);

        return this.badges.map(([id, label]) => `
            <option value="${id}" ${current === id ? "selected" : ""}>
                ${label}
            </option>
        `).join("");
    }
};

window.XSDBPlatforms = XSDBPlatforms;
