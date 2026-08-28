let librarySection = "games";
let librarySort = "az";
let librarySearch = "";
let libraryPlatform = "all";

const libraryPlatforms = [
    ["all", "All", ""],
    ["steam", "Steam", "steam"],
    ["epic", "Epic", "epic"],
    ["battlenet", "Battle.net", "battlenet"],
    ["gog", "GOG", "gog"],
    ["pc", "PC", "pc"],
    ["xbox", "Xbox", "xbox"]
];

function renderLibrary() {
    if (App.currentPage !== "library")
        return;

    const root = document.getElementById("page-root");
    const items = getLibraryItems();
    const gamesCount = App.games.filter(item => item.libraryKind !== "app").length;
    const appsCount = App.games.filter(item => item.libraryKind === "app").length;
    const profile = App.profile || {};
    const storage = App.systemInfo;
    const used = Math.max(0, Math.min(100, Number(storage?.usedPercent || 0)));

    root.innerHTML = `
        <div class="library-shell v7-library-shell">
            <aside class="v7-library-sidebar">
                <button class="library-profile profile-button focusable v7-library-profile"
                        type="button"
                        onclick="App.page('profile')">
                    <div class="avatar"
                         style="${profile.avatar ? `background-image:url('${profile.avatar}')` : ""}">
                        ${profile.avatar ? "" : escapeHtml((profile.name || "U")[0])}
                    </div>

                    <div class="profile-copy" style="display:flex">
                        <strong>${escapeHtml(profile.name || "User")}</strong>
                        <span>@${escapeHtml(profile.gamertag || profile.name || "User")}</span>
                    </div>
                </button>

                <label class="v7-library-search">
                    <img src="./assets/icons/search.png" alt="">
                    <input id="library-search"
                           type="search"
                           autocomplete="off"
                           spellcheck="false"
                           placeholder="Search"
                           value="${escapeAttribute(librarySearch)}">
                </label>

                <nav class="v7-library-nav">
                    ${libraryNavButton("games", "controller", "Games", gamesCount)}
                    ${libraryNavButton("apps", "apps", "Apps", appsCount)}

                    <button class="v7-library-nav-button focusable"
                            type="button"
                            disabled
                            style="opacity:.42">
                        <img src="./assets/icons/groups.png" alt="">
                        <span>Groups</span>
                        <span class="count">0</span>
                    </button>

                    ${libraryNavButton("all", "library", "Full library", App.games.length)}

                    <div class="v7-library-rule"></div>

                    <button class="v7-library-nav-button focusable"
                            type="button"
                            onclick="openAddGameMenu()">
                        <img src="./assets/icons/manage.png" alt="">
                        <span>Manage</span>
                        <span class="count"></span>
                    </button>

                    <button class="v7-library-nav-button focusable"
                            type="button"
                            onclick="openLauncherImport('all')">
                        <span class="fluent-icon" style="width:20px;text-align:center">&#xE71B;</span>
                        <span>Scan PC launchers</span>
                        <span class="count"></span>
                    </button>

                    <div class="v7-library-queue">Queue <span style="float:right">0</span></div>
                </nav>

                <div class="v7-library-storage">
                    ${renderLibraryInstallLine()}
                    ${renderStorageBlock(storage, used)}
                </div>
            </aside>

            <section class="v7-library-main">
                <h1 class="v7-library-title">${librarySectionTitle()}</h1>

                ${renderPlatformFilters()}

                ${
                    items.length
                        ? `<div class="v7-library-grid">${items.map(renderLibraryCard).join("")}</div>`
                        : renderLibraryEmptyState()
                }
            </section>
        </div>
    `;

    const search = document.getElementById("library-search");

    search?.addEventListener("input", event => {
        librarySearch = event.target.value;
        renderLibrary();

        setTimeout(() => {
            const input = document.getElementById("library-search");
            input?.focus();
            input?.setSelectionRange(input.value.length, input.value.length);
        }, 0);
    });

    setTimeout(() => refreshSpatialFocus(true), 25);
}

function libraryNavButton(section, icon, label, count) {
    return `
        <button class="v7-library-nav-button focusable ${librarySection === section ? "active" : ""}"
                type="button"
                onclick="setLibrarySection('${section}')">
            <img src="./assets/icons/${icon}.png" alt="">
            <span>${label}</span>
            <span class="count">${count}</span>
        </button>
    `;
}

function librarySectionTitle() {
    switch (librarySection) {
        case "apps":
            return "Apps";
        case "all":
            return "Full library";
        default:
            return "Games";
    }
}

function setLibrarySection(section) {
    librarySection = ["games", "apps", "all"].includes(section)
        ? section
        : "games";

    // Platform filters are game-oriented. Apps and the full library start at All.
    if (librarySection !== "games")
        libraryPlatform = "all";

    renderLibrary();
}

function setLibrarySort(sort) {
    librarySort = sort;
    renderLibrary();
}

function setLibraryPlatform(platform) {
    libraryPlatform = libraryPlatforms.some(([id]) => id === platform)
        ? platform
        : "all";

    renderLibrary();
}

function getItemPlatform(item) {
    const explicit = XSDBPlatforms.normalize(item.platformBadge);

    if (explicit)
        return explicit;

    if (item.type === "Steam")
        return "steam";

    if (item.type === "Executable")
        return "pc";

    return "pc";
}

function getPlatformCount(platform) {
    return App.games.filter(item => {
        if (item.libraryKind === "app")
            return false;

        if (platform === "all")
            return true;

        return getItemPlatform(item) === platform;
    }).length;
}

function getLibraryItems() {
    const query = librarySearch.trim().toLowerCase();

    return App.games
        .filter(item => {
            if (query && !String(item.name || "").toLowerCase().includes(query))
                return false;

            if (librarySection === "games" && item.libraryKind === "app")
                return false;

            if (librarySection === "apps" && item.libraryKind !== "app")
                return false;

            if (librarySection === "games" &&
                libraryPlatform !== "all" &&
                getItemPlatform(item) !== libraryPlatform) {
                return false;
            }

            return true;
        })
        .sort((a, b) => {
            switch (librarySort) {
                case "recent":
                    return new Date(b.lastPlayed || 0) - new Date(a.lastPlayed || 0);
                case "added":
                    return new Date(b.addedAt || 0) - new Date(a.addedAt || 0);
                default:
                    return String(a.name || "").localeCompare(
                        String(b.name || ""),
                        undefined,
                        { sensitivity: "base" }
                    );
            }
        });
}

function renderPlatformFilters() {
    if (librarySection !== "games")
        return "";

    return `
        <div class="v7-platform-filter-row" aria-label="Game platforms">
            ${libraryPlatforms.map(([id, label, badge]) => {
                const count = getPlatformCount(id);
                const icon = badge ? XSDBPlatforms.image(badge) : "";
                return `
                    <button class="v7-platform-filter focusable ${id === "all" ? "all" : ""} ${libraryPlatform === id ? "active" : ""}"
                            type="button"
                            onclick="setLibraryPlatform('${id}')"
                            title="${escapeAttribute(label)} · ${count} game${count === 1 ? "" : "s"}"
                            aria-label="${escapeAttribute(label)}">
                        ${id === "all"
                            ? `<span class="fluent-icon" aria-hidden="true">&#xE8A9;</span>`
                            : `<img src="${icon}" alt="">`}
                    </button>
                `;
            }).join("")}
        </div>
    `;
}

function renderLibraryCard(game) {
    const image = game.cover || game.icon || "";
    const badge = XSDBPlatforms.image(game.platformBadge || getItemPlatform(game));

    return `
        <button class="v7-library-card focusable"
                type="button"
                data-game-id="${game.id}"
                onclick="openGameDetails(${game.id})"
                ondblclick="launchLibraryGame(${game.id})"
                oncontextmenu="event.preventDefault();openGameEditor(${game.id})"
                title="${escapeAttribute(game.name)}">
            <div class="v7-library-cover-wrap">
                ${
                    image
                        ? `<img class="v7-library-cover" src="${escapeAttribute(image)}" alt="">`
                        : `
                            <div class="v7-library-cover-placeholder">
                                <img src="./assets/icons/controller.png" alt="">
                            </div>
                          `
                }

                ${badge ? `<img class="v7-platform-badge" src="${badge}" alt="">` : ""}
            </div>

            <div class="v7-library-caption">
                <strong>${escapeHtml(game.name)}</strong>
                <span>${game.libraryKind === "app" ? "App" : readableGameType(game.type)}</span>
            </div>
        </button>
    `;
}

function renderLibraryInstallLine() {
    const current = App.activity?.isPlaying
        ? App.games.find(item => item.id === App.activity.gameId)
        : null;

    if (!current)
        return "";

    return `
        <div class="v7-install-line">
            <strong>${escapeHtml(current.name)}</strong>
            <span>Running</span>
        </div>
    `;
}

function renderStorageBlock(storage, used) {
    if (!storage?.totalBytes) {
        return `
            <div class="v7-storage-row">
                <div class="v7-storage-copy">
                    <strong>All storage</strong>
                    <span>Loading...</span>
                </div>

                <div class="v7-storage-ring" style="--used:0">
                    0.0%
                </div>
            </div>
        `;
    }

    const drive = escapeHtml(storage.volumeLabel || storage.driveName || "Drive");
    const fileSystem = storage.fileSystem
        ? ` · ${escapeHtml(storage.fileSystem)}`
        : "";

    return `
        <div class="v7-storage-row">
            <div class="v7-storage-copy">
                <strong>All storage</strong>
                <span>${formatBytes(storage.freeBytes)} free</span>
                <small>
                    ${formatBytes(storage.usedBytes)} used of ${formatBytes(storage.totalBytes)}<br>
                    ${drive}${fileSystem}
                </small>
            </div>

            <div class="v7-storage-ring" style="--used:${used.toFixed(1)}">
                ${used.toFixed(1)}%
            </div>
        </div>
    `;
}

function readableGameType(type) {
    switch (type) {
        case "Executable":
            return "Windows";
        case "Shortcut":
            return "Shortcut";
        case "Steam":
            return "Steam";
        default:
            return type || "Game";
    }
}

function renderLibraryEmptyState() {
    const platformName = libraryPlatforms.find(([id]) => id === libraryPlatform)?.[1] || "";

    return `
        <div class="empty-state" style="margin-top:20px">
            <div>
                <img src="./assets/icons/library.png" alt="">
                <strong style="display:block;color:#fff">Nothing here yet</strong>
                <span style="display:block;margin-top:5px">
                    ${
                        librarySection === "games" && libraryPlatform !== "all"
                            ? `No ${escapeHtml(platformName)} games were found in this category.`
                            : "Add a game or app, or change the current search."
                    }
                </span>
                <button class="action primary with-icon focusable"
                        style="margin-top:14px"
                        onclick="openAddGameMenu()">
                    <img src="./assets/icons/plus.png" alt="">
                    Add to library
                </button>
            </div>
        </div>
    `;
}

function openGameDetails(id) {
    const game = App.games.find(item => item.id === id);
    if (!game)
        return;

    const badge = XSDBPlatforms.image(game.platformBadge);

    App.showOverlay(`
        <div class="overlay" onclick="overlayBackdropClose(event)">
            <div class="panel compact" onclick="event.stopPropagation()">
                <div class="panel-header">
                    <div>
                        <h2>${escapeHtml(game.name)}</h2>
                        <p>${game.libraryKind === "app" ? "Application" : escapeHtml(readableGameType(game.type))}</p>
                    </div>

                    <button class="close-button focusable" onclick="App.closeOverlay()">
                        <img src="./assets/icons/close.png" alt="Close">
                    </button>
                </div>

                <div class="panel-body">
                    <div class="game-detail">
                        <div class="game-detail-cover"
                             style="position:relative;${game.cover ? `background-image:url('${game.cover}')` : ""}">
                            ${badge ? `<img class="v7-platform-badge" src="${badge}" alt="">` : ""}
                        </div>

                        <div class="game-detail-copy">
                            <h3>${escapeHtml(game.name)}</h3>
                            <p>${escapeHtml(game.description || "No description added yet.")}</p>

                            <div class="action-row" style="justify-content:flex-start">
                                <button class="action primary with-icon focusable"
                                        onclick="launchLibraryGame(${game.id})">
                                    <img src="./assets/icons/play.png" alt="">
                                    ${game.libraryKind === "app" ? "Open" : "Play"}
                                </button>

                                <button class="action with-icon focusable"
                                        onclick="App.closeOverlay();setTimeout(()=>openGameEditor(${game.id}),30)">
                                    <img src="./assets/icons/edit.png" alt="">
                                    Edit
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `);
}

function launchLibraryGame(id) {
    App.send({ type: "launchGame", id });
    App.closeOverlay();
}

function overlayBackdropClose(event) {
    if (event.target.classList.contains("overlay"))
        App.closeOverlay();
}

function openSteamImport() {
    App.showOverlay(`
        <div class="overlay" onclick="overlayBackdropClose(event)">
            <div class="panel" onclick="event.stopPropagation()">
                <div class="panel-header">
                    <div>
                        <h2>Import from Steam</h2>
                        <p>Select an installed Steam game to add it to your library.</p>
                    </div>

                    <button class="close-button focusable" onclick="App.closeOverlay()">
                        <img src="./assets/icons/close.png" alt="Close">
                    </button>
                </div>

                <div class="panel-body">
                    <div id="steam-results" class="empty-state">
                        <div>
                            <img src="./assets/icons/controller.png" alt="">
                            <strong style="display:block;color:#fff">Scanning Steam libraries...</strong>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `);

    App.send({ type: "scanSteam" });
}

window.handleSteamScanResult = function(games) {
    const root = document.getElementById("steam-results");
    if (!root)
        return;

    if (!games.length) {
        root.className = "empty-state";
        root.innerHTML = `
            <div>
                <img src="./assets/icons/info.png" alt="">
                <strong style="display:block;color:#fff">No Steam games found</strong>
                <span style="display:block;margin-top:5px">
                    Steam may be installed elsewhere or no games are currently installed.
                </span>
            </div>
        `;
        return;
    }

    root.className = "steam-list";
    root.innerHTML = games.map(game => `
        <button class="steam-item focusable"
                onclick="importSteamGame(${game.appId}, '${escapeJsString(game.name)}', '${escapeJsString(game.fullInstallPath || "")}')">
            <strong>${escapeHtml(game.name)}</strong>
            <span>App ID ${game.appId}</span>
        </button>
    `).join("");

    refreshSpatialFocus(true);
};

function importSteamGame(appId, name, installPath = "") {
    App.closeOverlay();
    setTimeout(() => openSteamGameEditor(appId, name, installPath), 25);
}

window.renderLibrary = renderLibrary;
window.setLibrarySection = setLibrarySection;
window.launchLibraryGame = launchLibraryGame;
window.openGameDetails = openGameDetails;
window.openSteamImport = openSteamImport;

document.addEventListener("app:page", event => {
    if (event.detail === "library") {
        App.send({ type: "requestSystemInfo" });
        renderLibrary();
    }
});
