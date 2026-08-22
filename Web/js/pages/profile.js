const profileThemes = [
    ["nebula-purple", "Nebula"],
    ["xbox-green", "Green"],
    ["midnight-blue", "Midnight"],
    ["sunset", "Sunset"],
    ["og", "OG"],
    ["fullpower", "Full Power"],
    ["newgen", "New Generation"],
    ["blocks", "World Made of Blocks"],
    ["rad", "Fallout"],
    ["halo", "Master Chief"],
    ["carbon", "Carbon"]
];

const profileTagPresets = ["ULTIMATE", "FOUNDER", "BETA", "DEV"];

function renderProfilePage() {
    if (App.currentPage !== "profile")
        return;

    const root = document.getElementById("page-root");
    const profile = App.profile || {};
    const theme = profile.theme || "nebula-purple";
    const tags = Array.isArray(profile.tags) ? profile.tags : [];

    root.innerHTML = `
        <section class="profile-page v7-profile-page">
            <div class="v7-profile-backdrop"
                 style="background-image:url('./assets/wallpapers/${theme}.png')">
            </div>

            <div class="v7-profile-status-bar">
                <img src="./assets/icons/sound.png" alt="" style="width:16px;height:16px;opacity:.8">
                <span id="profile-clock">${new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span>
            </div>

            <div class="v7-profile-layout">
                <div class="v7-profile-left">
                    <div class="v7-profile-field gamertag">
                        <strong>${escapeHtml(profile.gamertag || profile.name || "User")}</strong>
                        ${renderProfileTags(tags)}
                    </div>

                    <div class="v7-profile-field">
                        <label>Location</label>
                        <span>${escapeHtml(profile.location || "Home")}</span>
                    </div>

                    <div class="v7-profile-field">
                        <span>${escapeHtml(profile.bio || "Ready to play.")}</span>
                    </div>
                </div>

                <div class="v7-profile-center">
                    <div class="v7-profile-avatar-large"
                         style="${profile.avatar ? `background-image:url('${profile.avatar}')` : ""}">
                        ${profile.avatar ? "" : escapeHtml((profile.name || "U")[0].toUpperCase())}
                    </div>
                </div>

                <div class="v7-profile-right">
                    <button class="v7-profile-menu-button focusable"
                            type="button"
                            onclick="openProfileEditor()">
                        <img src="./assets/icons/edit.png" alt="">
                        <span>Edit profile</span>
                    </button>

                    <button class="v7-profile-menu-button focusable"
                            type="button"
                            onclick="App.send({type:'chooseAvatar'})">
                        <img src="./assets/icons/profile.png" alt="">
                        <span>Change gamerpic</span>
                    </button>

                    <button class="v7-profile-menu-button focusable"
                            type="button"
                            onclick="App.page('settings');setTimeout(()=>{settingsSection='personalization';renderSettings()},30)">
                        <img src="./assets/icons/palette.png" alt="">
                        <span>Dashboard personalization</span>
                    </button>

                    <div class="v7-profile-theme-panel">
                        <div class="v7-profile-theme-header">
                            <strong>${escapeHtml(profileThemes.find(([id]) => id === theme)?.[1] || "Profile theme")}</strong>
                            <span style="font-size:10px;color:rgba(255,255,255,.55)">Theme</span>
                        </div>

                        <div class="v7-profile-theme-grid">
                            ${profileThemes.map(([id, label]) => `
                                <button class="v7-profile-theme-dot focusable ${theme === id ? "selected" : ""}"
                                        type="button"
                                        title="${label}"
                                        style="background-image:url('./assets/wallpapers/${id}.png')"
                                        onclick="setProfileTheme('${id}')">
                                </button>
                            `).join("")}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    `;

    setTimeout(() => refreshSpatialFocus(true), 25);
}

function renderProfileTags(tags) {
    if (!tags.length)
        return "";

    return `
        <div class="v7-profile-tags">
            ${tags.map(tag => `<span class="v7-profile-tag">${escapeHtml(tag)}</span>`).join("")}
        </div>
    `;
}

function openProfileEditor() {
    const profile = App.profile || {};
    const tags = Array.isArray(profile.tags) ? profile.tags : [];

    App.showOverlay(`
        <div class="overlay" onclick="overlayBackdropClose(event)">
            <div class="panel" onclick="event.stopPropagation()">
                <div class="panel-header">
                    <div>
                        <h2>Customize profile</h2>
                        <p>Profile data is stored locally by XSDB.</p>
                    </div>

                    <button class="close-button focusable" onclick="App.closeOverlay()">
                        <img src="./assets/icons/close.png" alt="Close">
                    </button>
                </div>

                <div class="panel-body">
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Display name</label>
                            <input id="profile-display-name"
                                   class="text-input"
                                   maxlength="32"
                                   value="${escapeAttribute(profile.name || "User")}">
                        </div>

                        <div class="form-group">
                            <label>Gamertag</label>
                            <input id="profile-gamertag"
                                   class="text-input"
                                   maxlength="32"
                                   value="${escapeAttribute(profile.gamertag || profile.name || "User")}">
                        </div>

                        <div class="form-group">
                            <label>Status</label>
                            <select id="profile-status" class="select-input">
                                ${["Online", "Busy", "Away", "Offline"].map(status => `
                                    <option value="${status}" ${profile.status === status ? "selected" : ""}>
                                        ${status}
                                    </option>
                                `).join("")}
                            </select>
                        </div>

                        <div class="form-group">
                            <label>Location</label>
                            <input id="profile-location"
                                   class="text-input"
                                   maxlength="60"
                                   value="${escapeAttribute(profile.location || "Home")}">
                        </div>

                        <div class="form-group full">
                            <label>Profile tags</label>
                            <input id="profile-tags"
                                   class="text-input"
                                   maxlength="120"
                                   value="${escapeAttribute(tags.join(", "))}"
                                   placeholder="ULTIMATE, DEV, BETA">
                            <span style="margin-top:6px;color:var(--muted);font-size:10px">
                                Separate tags with commas. Up to 6 tags, 18 characters each.
                            </span>

                            <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:9px">
                                ${profileTagPresets.map(tag => `
                                    <button class="action focusable"
                                            type="button"
                                            onclick="addProfileTagPreset('${tag}')">
                                        ${tag}
                                    </button>
                                `).join("")}
                            </div>
                        </div>

                        <div class="form-group full">
                            <label>Bio</label>
                            <textarea id="profile-bio"
                                      class="text-area"
                                      maxlength="180">${escapeHtml(profile.bio || "")}</textarea>
                        </div>
                    </div>

                    <div class="action-row">
                        <button class="action focusable" onclick="App.closeOverlay()">
                            Cancel
                        </button>

                        <button class="action primary with-icon focusable" onclick="saveProfileEditor()">
                            <img src="./assets/icons/check.png" alt="">
                            Save profile
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `);
}

function addProfileTagPreset(tag) {
    const input = document.getElementById("profile-tags");
    if (!input)
        return;

    const values = input.value
        .split(",")
        .map(value => value.trim())
        .filter(Boolean);

    if (!values.some(value => value.toLowerCase() === tag.toLowerCase()))
        values.push(tag);

    input.value = values.slice(0, 6).join(", ");
}

function parseProfileTags(value) {
    return String(value || "")
        .split(",")
        .map(tag => tag.trim())
        .filter(Boolean)
        .filter((tag, index, array) =>
            array.findIndex(item => item.toLowerCase() === tag.toLowerCase()) === index
        )
        .slice(0, 6)
        .map(tag => tag.slice(0, 18));
}

function saveProfileEditor() {
    const value = id => document.getElementById(id)?.value ?? "";

    const name = value("profile-display-name").trim();
    const gamertag = value("profile-gamertag").trim();

    if (!name || !gamertag) {
        App.toast("Display name and gamertag are required.");
        return;
    }

    App.send({
        type: "saveProfile",
        name,
        gamertag,
        bio: value("profile-bio").trim(),
        location: value("profile-location").trim(),
        status: value("profile-status"),
        theme: App.profile?.theme || "nebula-purple",
        tags: parseProfileTags(value("profile-tags"))
    });

    App.closeOverlay();
}

function setProfileTheme(theme) {
    const profile = App.profile || {};

    App.send({
        type: "saveProfile",
        name: profile.name || "User",
        gamertag: profile.gamertag || profile.name || "User",
        bio: profile.bio || "",
        location: profile.location || "",
        status: profile.status || "Online",
        theme,
        tags: Array.isArray(profile.tags) ? profile.tags : []
    });

    App.profile = {
        ...profile,
        theme
    };

    renderProfilePage();
}

window.renderProfilePage = renderProfilePage;
window.openProfileEditor = openProfileEditor;
window.addProfileTagPreset = addProfileTagPreset;

document.addEventListener("app:page", event => {
    document.body.classList.toggle("profile-page-mode", event.detail === "profile");

    if (event.detail === "profile")
        renderProfilePage();
});
