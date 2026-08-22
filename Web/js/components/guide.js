let guideSection = "home";

const guideTabs = [
    ["home", "home", "Home"],
    ["people", "profile", "People"],
    ["messages", "news", "Messages"],
    ["games", "controller", "Games & apps"],
    ["capture", "more", "Capture & share"],
    ["profile", "profile", "Profile & system"]
];

function toggleGuide() {
    const root = document.getElementById("guide-root");

    if (root?.innerHTML) {
        closeGuide();
        return;
    }

    openGuide("home");
}

function openGuide(section = "home") {
    guideSection = guideTabs.some(([id]) => id === section)
        ? section
        : "home";

    renderGuide();
    playSound("open");
}

function closeGuide() {
    const root = document.getElementById("guide-root");
    if (!root?.innerHTML)
        return;

    root.innerHTML = "";
    setTimeout(() => refreshSpatialFocus(true), 25);
    updateControllerHints?.();
}

function guideCycleTab(direction) {
    let index = guideTabs.findIndex(([id]) => id === guideSection);
    if (index < 0)
        index = 0;

    index = (index + direction + guideTabs.length) % guideTabs.length;
    guideSection = guideTabs[index][0];
    renderGuide();
    playSound("navigate");
}

function guideNavigate(page) {
    closeGuide();
    App.page(page);
}

function guideStore() {
    closeGuide();
    App.send({ type: "openStore" });
}

function guideSearch() {
    closeGuide();
    App.page("library");
    setTimeout(() => document.getElementById("library-search")?.focus(), 70);
}

function guideFullscreen() {
    App.send({ type: "toggleFullscreen" });
    closeGuide();
}

function renderGuide() {
    const root = document.getElementById("guide-root");
    if (!root)
        return;

    root.innerHTML = `
        <div class="guide-overlay" onclick="guideBackdropClick(event)">
            <aside class="guide-panel v7-guide-panel" onclick="event.stopPropagation()">
                <div class="v7-guide-tabs">
                    ${guideTabs.map(([id, icon, label]) => `
                        <button class="v7-guide-tab ${guideSection === id ? "active" : ""}"
                                type="button"
                                title="${label}"
                                onclick="guideSection='${id}';renderGuide()">
                            <img src="./assets/icons/${icon}.png" alt="">
                        </button>
                    `).join("")}
                </div>

                <div class="v7-guide-body">
                    ${renderGuideSection()}
                </div>

                <div class="v7-guide-footer">
                    <button class="focusable" type="button" title="Notifications">
                        <img src="./assets/icons/info.png" alt="">
                    </button>

                    <button class="focusable" type="button" onclick="guideStore()" title="Store">
                        <img src="./assets/icons/store.png" alt="">
                    </button>

                    <button class="focusable" type="button" onclick="guideSearch()" title="Search">
                        <img src="./assets/icons/search.png" alt="">
                    </button>

                    <button class="focusable" type="button"
                            onclick="closeGuide();settingsSection='sound';App.page('settings')"
                            title="Audio">
                        <img src="./assets/icons/sound.png" alt="">
                    </button>

                    <button class="focusable" type="button"
                            onclick="guideSection='profile';renderGuide()"
                            title="Profile & system">
                        <img src="./assets/icons/profile.png" alt="">
                    </button>
                </div>
            </aside>
        </div>
    `;

    setTimeout(() => refreshSpatialFocus(true), 25);
    updateControllerHints?.();
}

function renderGuideSection() {
    switch (guideSection) {
        case "profile":
            return renderGuideProfileSystem();

        case "games":
            return `
                <div class="v7-guide-title">Games & apps</div>
                ${guideRow("library", "My games & apps", `${App.games.length} items in your library.`, "guideNavigate('library')")}
                ${guideRow("plus", "Add to library", "Add a game, app or shortcut.", "closeGuide();App.page('library');setTimeout(openAddGameMenu,40)")}
                <div class="v7-guide-divider"></div>
                ${renderGuideRecentItems()}
            `;

        case "people":
            return `
                <div class="v7-guide-title">People</div>
                ${guideRow("profile", "My profile", "View and customize your local profile.", "guideNavigate('profile')")}
                ${guideRow("profile", "Add or switch", `${XSDBProfileSelector.profiles.length} local profiles available.`, "closeGuide();XSDBProfileSelector.open(true)")}
            `;

        case "messages":
            return `
                <div class="v7-guide-title">Messages</div>
                ${guideRow("info", "No messages", "Social messaging is not enabled in this build.", "closeGuide()")}
            `;

        case "capture":
            return `
                <div class="v7-guide-title">Capture & share</div>
                ${guideRow("info", "Capture integration", "Reserved for a future Windows capture integration.", "closeGuide()")}
            `;

        default:
            return `
                <div class="v7-guide-title">Home</div>
                ${guideRow("home", "Home", "Return to the dashboard.", "guideNavigate('home')")}
                ${guideRow("library", "My games & apps", `${App.games.length} items available.`, "guideNavigate('library')")}
                ${App.activity?.isPlaying
                    ? guideRow("play", App.activity.gameName, "Currently playing", "closeGuide()")
                    : ""}
                <div class="v7-guide-divider"></div>
                ${renderGuideRecentItems()}
            `;
    }
}

function renderGuideProfileSystem() {
    const profile = App.profile || {};

    return `
        <div class="v7-guide-title">Profile & system</div>

        <button class="v7-guide-row v7-guide-profile-row focusable"
                type="button"
                onclick="guideNavigate('profile')">
            <div class="avatar"
                 style="${profile.avatar ? `background-image:url('${profile.avatar}')` : ""}">
                ${profile.avatar ? "" : escapeHtml((profile.name || "U")[0])}
            </div>

            <span>
                <strong>${escapeHtml(profile.name || "User")}</strong>
                <small>@${escapeHtml(profile.gamertag || profile.name || "User")}</small>
            </span>
        </button>

        ${guideRow("profile", "Add or switch", "Choose another local profile.", "closeGuide();XSDBProfileSelector.open(true)")}
        ${guideRow("back", "Sign out", "Return to profile selection.", "closeGuide();XSDBProfileSelector.open(true)")}

        <div class="v7-guide-divider"></div>

        ${guideRow("settings", "Settings", "Open XSDB settings.", "guideNavigate('settings')")}
        ${guideRow("palette", "Customize the guide", "Open personalization settings.", "closeGuide();settingsSection='personalization';App.page('settings')")}

        <div class="v7-guide-divider"></div>

        ${guideRow("info", "XSDB support", "Open the XSDB project page.", "closeGuide();App.openUrl('https://github.com/CrazyDelta112/Project-XSDB')")}
        ${guideRow("power", "Power", "Close XSDB.", "App.send({type:'closeApp'})")}
    `;
}

function renderGuideRecentItems() {
    const recent = [...App.games]
        .sort((a, b) =>
            new Date(b.lastPlayed || b.addedAt || 0) -
            new Date(a.lastPlayed || a.addedAt || 0)
        )
        .slice(0, 4);

    if (!recent.length)
        return "";

    return `
        <div style="padding:6px 9px;color:rgba(255,255,255,.48);font-size:9px;text-transform:uppercase;letter-spacing:.08em">
            Recent
        </div>

        ${recent.map(game => {
            const image = game.icon || game.cover || "";

            return `
                <button class="v7-guide-row v7-guide-recent focusable"
                        type="button"
                        onclick="closeGuide();launchLibraryGame(${game.id})">
                    <div class="v7-guide-cover"
                         style="${image ? `background-image:url('${image}')` : ""}">
                    </div>

                    <span>
                        <strong>${escapeHtml(game.name)}</strong>
                        <small>${game.libraryKind === "app" ? "App" : "Game"}</small>
                    </span>
                </button>
            `;
        }).join("")}
    `;
}

function guideRow(icon, title, subtitle, action) {
    return `
        <button class="v7-guide-row focusable"
                type="button"
                onclick="${action}">
            <img src="./assets/icons/${icon}.png" alt="">
            <span>
                <strong>${escapeHtml(title)}</strong>
                <small>${escapeHtml(subtitle)}</small>
            </span>
        </button>
    `;
}

function guideBackdropClick(event) {
    if (event.target.classList.contains("guide-overlay"))
        closeGuide();
}

window.toggleGuide = toggleGuide;
window.openGuide = openGuide;
window.closeGuide = closeGuide;
window.renderGuide = renderGuide;
window.guideCycleTab = guideCycleTab;
