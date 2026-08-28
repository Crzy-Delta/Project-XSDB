let editingGameId = null;
let editorDraft = null;
const launcherScanCache = {};

function createEmptyDraft(type = "executable") {
    return {
        name: "",
        gameType: type,
        steamAppId: null,
        steamInstallPath: "",
        executablePath: "",
        launchUri: "",
        icon: "",
        cover: "",
        background: "",
        description: "",
        platformBadge: "",
        libraryKind: "game",
        favorite: false
    };
}

function draftFromGame(game) {
    return {
        name: game?.name || "",
        gameType: game?.type === "Steam" ? "steam" : game?.type === "Shortcut" ? "shortcut" : "executable",
        steamAppId: game?.steamAppId || null,
        steamInstallPath: game?.steamInstallPath || "",
        executablePath: game?.executablePath || "",
        launchUri: game?.launchUri || "",
        icon: game?.icon || "",
        cover: game?.cover || "",
        background: game?.background || "",
        description: game?.description || "",
        platformBadge: game?.platformBadge || "",
        libraryKind: game?.libraryKind === "app" ? "app" : "game",
        favorite: !!game?.favorite
    };
}

function openAddGameMenu() {
    App.showOverlay(`
        <div class="overlay" onclick="overlayBackdropClose(event)">
            <div class="panel" onclick="event.stopPropagation()">
                <div class="panel-header">
                    <div>
                        <h2>Add to library</h2>
                        <p>Manual entries and launcher scans are now in one place.</p>
                    </div>
                    <button class="close-button focusable" onclick="App.closeOverlay()"><img src="./assets/icons/close.png" alt="Close"></button>
                </div>
                <div class="panel-body">
                    <div class="source-grid v16-source-grid">
                        ${sourceCard("&#xE7FC;", "Windows game", "Choose an EXE and customize its artwork.", "openGameEditor(null,'executable','game')")}
                        ${sourceCard("&#xE8F1;", "Application", "Add a launcher, utility or desktop app.", "openGameEditor(null,'executable','app')")}
                        ${sourceCard("S", "Steam", "Scan installed Steam libraries.", "App.closeOverlay();setTimeout(openSteamImport,25)", "steam")}
                        ${sourceCard("E", "Epic Games", "Scan Epic launcher manifests.", "openLauncherImport('epic')", "epic")}
                        ${sourceCard("B", "Battle.net", "Best-effort scan of installed Blizzard / Activision titles.", "openLauncherImport('battlenet')", "battlenet")}
                        ${sourceCard("G", "GOG", "Scan GOG registry entries and installations.", "openLauncherImport('gog')", "gog")}
                        ${sourceCard("&#xE71B;", "Scan PC launchers", "Scan Epic, Battle.net and GOG together.", "openLauncherImport('all')")}
                        ${sourceCard("&#xE71B;", "Shortcut / URL", "Add a custom protocol or URL launcher entry.", "openGameEditor(null,'shortcut','app')")}
                    </div>
                </div>
            </div>
        </div>
    `);
}

function sourceCard(glyph, title, description, action, platform = "") {
    const image = platform ? XSDBPlatforms.image(platform) : "";
    return `
        <button class="source-card focusable" onclick="${action}">
            ${image
                ? `<img src="${image}" alt="">`
                : `<span class="fluent-icon" style="font-size:29px;min-height:30px">${glyph}</span>`}
            <div><strong>${escapeHtml(title)}</strong><span>${escapeHtml(description)}</span></div>
        </button>
    `;
}

function openLauncherImport(source = "all") {
    const title = source === "all" ? "Scan PC launchers" : `Import from ${launcherLabel(source)}`;

    App.showOverlay(`
        <div class="overlay" onclick="overlayBackdropClose(event)">
            <div class="panel" onclick="event.stopPropagation()">
                <div class="panel-header">
                    <div><h2>${escapeHtml(title)}</h2><p>Installed games are detected locally. Nothing is uploaded.</p></div>
                    <button class="close-button focusable" onclick="App.closeOverlay()"><img src="./assets/icons/close.png" alt="Close"></button>
                </div>
                <div class="panel-body">
                    <div class="launcher-scan-toolbar">
                        <span>${source === "battlenet" ? "Battle.net detection is best-effort and may miss some installations." : "Choose a detected title to review it before adding it."}</span>
                        <button class="action focusable" onclick="requestLauncherScan('${source}')">Scan again</button>
                    </div>
                    <div id="launcher-results" class="empty-state">
                        <div><span class="fluent-icon" style="font-size:32px">&#xE71B;</span><strong style="display:block;color:#fff;margin-top:8px">Scanning installed launchers...</strong></div>
                    </div>
                </div>
            </div>
        </div>
    `);

    requestLauncherScan(source);
}

function requestLauncherScan(source) {
    const root = document.getElementById("launcher-results");
    if (root) {
        root.className = "empty-state";
        root.innerHTML = `<div><span class="fluent-icon" style="font-size:32px">&#xE71B;</span><strong style="display:block;color:#fff;margin-top:8px">Scanning...</strong></div>`;
    }

    App.send(source === "all"
        ? { type: "scanAllLaunchers" }
        : { type: "scanLauncher", source });
}

function launcherLabel(source) {
    return ({ epic: "Epic Games", battlenet: "Battle.net", gog: "GOG" })[source] || "PC launchers";
}

function handleLauncherScanResult(source, games) {
    launcherScanCache[source] = Array.isArray(games) ? games : [];
    const root = document.getElementById("launcher-results");
    if (!root)
        return;

    const combined = source === "all"
        ? launcherScanCache.all || []
        : launcherScanCache[source] || [];

    if (!combined.length) {
        root.className = "empty-state";
        root.innerHTML = `<div><span class="fluent-icon" style="font-size:31px">&#xE946;</span><strong style="display:block;color:#fff;margin-top:8px">No games found</strong><span style="display:block;margin-top:5px">Try another launcher or add the game manually.</span></div>`;
        return;
    }

    root.className = "launcher-import-list";
    root.innerHTML = combined.map((game, index) => {
        const platform = XSDBPlatforms.image(game.platformBadge || game.source);
        return `
            <button class="launcher-import-item focusable" onclick="importLauncherGame('${escapeJsString(source)}',${index})">
                <span class="launcher-import-icon">${platform ? `<img src="${platform}" alt="">` : `<span class="fluent-icon">&#xE7FC;</span>`}</span>
                <span class="launcher-import-copy"><strong>${escapeHtml(game.name || "Game")}</strong><small>${escapeHtml(game.installPath || game.executablePath || launcherLabel(game.source))}</small></span>
                <span class="fluent-icon launcher-import-arrow">&#xE76C;</span>
            </button>
        `;
    }).join("");

    refreshSpatialFocus(true);
}

function importLauncherGame(source, index) {
    const game = launcherScanCache[source]?.[index];
    if (!game)
        return;

    editingGameId = null;
    const prefersLauncherUri = !!game.launchUri;
    editorDraft = createEmptyDraft(prefersLauncherUri ? "shortcut" : (game.executablePath ? "executable" : "shortcut"));
    editorDraft.name = game.name || "Imported game";
    editorDraft.executablePath = prefersLauncherUri ? "" : (game.executablePath || "");
    editorDraft.launchUri = game.launchUri || "";
    editorDraft.platformBadge = XSDBPlatforms.normalize(game.platformBadge || game.source);
    editorDraft.libraryKind = "game";
    editorDraft.description = `Imported from ${launcherLabel(game.source || source)}.`;
    renderGameEditor();
}

function openGameEditor(id = null, forcedType = null, forcedKind = null) {
    editingGameId = id;
    const game = id ? App.games.find(item => item.id === id) : null;
    editorDraft = game ? draftFromGame(game) : createEmptyDraft(forcedType || "executable");

    if (forcedType) editorDraft.gameType = forcedType;
    if (forcedKind) editorDraft.libraryKind = forcedKind === "app" ? "app" : "game";
    renderGameEditor();
}

function openSteamGameEditor(appId, name, installPath = "") {
    editingGameId = null;
    editorDraft = createEmptyDraft("steam");
    editorDraft.name = name || "Steam game";
    editorDraft.steamAppId = Number(appId) || null;
    editorDraft.launchUri = editorDraft.steamAppId ? `steam://rungameid/${editorDraft.steamAppId}` : "";
    editorDraft.steamInstallPath = installPath || "";
    editorDraft.platformBadge = "steam";
    renderGameEditor();
}

function renderGameEditor() {
    if (!editorDraft)
        return;

    const isEditing = Number(editingGameId || 0) > 0;
    const sourceBadge = XSDBPlatforms.image(editorDraft.platformBadge);

    App.showOverlay(`
        <div class="overlay" onclick="overlayBackdropClose(event)">
            <div class="panel" onclick="event.stopPropagation()">
                <div class="panel-header">
                    <div><h2>${isEditing ? "Edit library item" : "Add to library"}</h2><p>Launch target, category, artwork and platform metadata.</p></div>
                    <button class="close-button focusable" onclick="App.closeOverlay()"><img src="./assets/icons/close.png" alt="Close"></button>
                </div>
                <div class="panel-body">
                    <div class="editor-layout">
                        <aside class="editor-preview">
                            <div><div id="editor-cover-preview" class="cover-preview" style="${backgroundStyle(editorDraft.cover)}"></div><div class="preview-caption">Library cover</div></div>
                            <div>
                                <div id="editor-background-preview" class="background-preview" style="${backgroundStyle(editorDraft.background)}"></div>
                                <div class="preview-caption">Game background</div>
                                <div class="editor-assets">
                                    <div id="editor-icon-preview" class="icon-preview" style="${backgroundStyle(editorDraft.icon)}"></div>
                                    <div><strong style="display:block;font-size:13px">Game icon</strong><span id="editor-icon-file" class="preview-caption">${escapeHtml(fileName(editorDraft.icon))}</span></div>
                                </div>
                            </div>
                        </aside>

                        <section>
                            ${sourceBadge ? `<div class="editor-source-note"><img src="${sourceBadge}" alt=""><span>Platform metadata: ${escapeHtml(launcherLabel(editorDraft.platformBadge))}</span></div>` : ""}
                            <div class="form-grid">
                                <div class="form-group full"><label>Name</label><input id="game-name" class="text-input focusable" value="${escapeAttribute(editorDraft.name)}" maxlength="100" placeholder="Game name"></div>
                                <div class="form-group"><label>Type</label><select id="game-type" class="select-input focusable" onchange="editorTypeChanged(this.value)"><option value="executable" ${editorDraft.gameType === "executable" ? "selected" : ""}>Windows executable</option><option value="steam" ${editorDraft.gameType === "steam" ? "selected" : ""}>Steam</option><option value="shortcut" ${editorDraft.gameType === "shortcut" ? "selected" : ""}>Shortcut / URI</option></select></div>
                                <div class="form-group"><label>Library category</label><select id="game-library-kind" class="select-input focusable"><option value="game" ${editorDraft.libraryKind !== "app" ? "selected" : ""}>Game</option><option value="app" ${editorDraft.libraryKind === "app" ? "selected" : ""}>App</option></select></div>
                                <div class="form-group"><label>Platform badge</label><div class="platform-badge-preview"><select id="game-platform-badge" class="select-input focusable" onchange="updatePlatformBadgePreview(this.value)">${XSDBPlatforms.options(editorDraft.platformBadge)}</select><img id="game-platform-preview" src="${XSDBPlatforms.image(editorDraft.platformBadge)}" alt="" style="${editorDraft.platformBadge ? "" : "display:none"}"></div></div>
                                <div class="form-group"><label>Favorite</label><button id="game-favorite" class="switch focusable ${editorDraft.favorite ? "on" : ""}" type="button" onclick="toggleEditorFavorite()" aria-label="Favorite"></button></div>
                                <div class="form-group full" id="executable-group"><label>Executable</label><div class="inline-input"><input id="game-executable" class="text-input focusable" value="${escapeAttribute(editorDraft.executablePath)}" placeholder="C:\\Games\\Game\\game.exe"><button class="action with-icon focusable" type="button" onclick="chooseExecutable()"><img src="./assets/icons/folder.png" alt="">Browse</button></div></div>
                                <div class="form-group" id="steam-id-group"><label>Steam App ID</label><input id="game-steam-id" class="text-input focusable" type="number" min="0" value="${editorDraft.steamAppId || ""}" placeholder="Optional"></div>
                                <div class="form-group"><label>Launch URI</label><input id="game-launch-uri" class="text-input focusable" value="${escapeAttribute(editorDraft.launchUri)}" placeholder="steam://... or custom URI"></div>
                                <div class="form-group"><label>Icon</label><button class="action with-icon focusable" type="button" onclick="chooseGameImage('icon')"><img src="./assets/icons/profile.png" alt="">Change icon</button></div>
                                <div class="form-group"><label>Cover</label><button class="action with-icon focusable" type="button" onclick="chooseGameImage('cover')"><img src="./assets/icons/wallpaper.png" alt="">Change cover</button></div>
                                <div class="form-group full"><label>Background</label><button class="action with-icon focusable" type="button" onclick="chooseGameImage('background')"><img src="./assets/icons/wallpaper.png" alt="">Change game background</button></div>
                                <div class="form-group full"><label>Description</label><textarea id="game-description" class="text-area focusable" placeholder="Optional description">${escapeHtml(editorDraft.description)}</textarea></div>
                            </div>
                            <div class="action-row">
                                ${isEditing ? `<button class="action danger with-icon focusable" type="button" style="margin-right:auto" onclick="deleteCurrentGame()"><img src="./assets/icons/trash.png" alt="">Remove</button>` : ""}
                                <button class="action focusable" type="button" onclick="App.closeOverlay()">Cancel</button>
                                <button class="action primary with-icon focusable" type="button" onclick="saveGame()"><img src="./assets/icons/check.png" alt="">${isEditing ? "Save changes" : "Add"}</button>
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </div>
    `);

    updateEditorTypeVisibility();
    setTimeout(() => refreshSpatialFocus(true), 25);
}

function backgroundStyle(value) { return value ? `background-image:url('${value}')` : ""; }

function collectEditorForm() {
    if (!editorDraft) return;
    const value = id => document.getElementById(id)?.value ?? "";
    editorDraft.name = value("game-name").trim();
    editorDraft.gameType = value("game-type") || editorDraft.gameType;
    editorDraft.executablePath = value("game-executable").trim();
    editorDraft.launchUri = value("game-launch-uri").trim();
    editorDraft.description = value("game-description");
    editorDraft.libraryKind = value("game-library-kind") === "app" ? "app" : "game";
    editorDraft.platformBadge = XSDBPlatforms.normalize(value("game-platform-badge"));
    const steamId = Number(value("game-steam-id") || 0);
    editorDraft.steamAppId = steamId > 0 ? steamId : null;

    // Keep platform metadata useful even when the user leaves the badge field
    // empty. It can still be changed manually afterwards.
    if (!editorDraft.platformBadge) {
        if (editorDraft.gameType === "steam") editorDraft.platformBadge = "steam";
        else if (editorDraft.gameType === "executable") editorDraft.platformBadge = "pc";
    }
}

function editorTypeChanged(type) { collectEditorForm(); editorDraft.gameType = type; updateEditorTypeVisibility(); }
function updateEditorTypeVisibility() {
    if (!editorDraft) return;
    const executable = document.getElementById("executable-group");
    const steam = document.getElementById("steam-id-group");
    if (executable) executable.style.opacity = editorDraft.gameType === "steam" ? ".55" : "1";
    if (steam) steam.style.opacity = editorDraft.gameType === "steam" ? "1" : ".55";
}
function toggleEditorFavorite() { collectEditorForm(); editorDraft.favorite = !editorDraft.favorite; document.getElementById("game-favorite")?.classList.toggle("on", editorDraft.favorite); }
function chooseExecutable() { collectEditorForm(); App.send({ type: "selectExecutable" }); }
function chooseGameImage(field) { collectEditorForm(); App.send({ type: "selectImage", field }); }
function applyEditorImage(field, path) {
    if (!editorDraft || !["icon", "cover", "background"].includes(field)) return;
    editorDraft[field] = path;
    const map = { icon: "editor-icon-preview", cover: "editor-cover-preview", background: "editor-background-preview" };
    const element = document.getElementById(map[field]);
    if (element) element.style.backgroundImage = path ? `url("${path}")` : "";
    if (field === "icon") { const label = document.getElementById("editor-icon-file"); if (label) label.textContent = fileName(path); }
}
function updatePlatformBadgePreview(value) { const image = document.getElementById("game-platform-preview"); if (!image) return; const src = XSDBPlatforms.image(value); image.src = src; image.style.display = src ? "" : "none"; }

function normalizedLaunchValue(value) {
    return String(value || "")
        .trim()
        .replaceAll("/", "\\")
        .toLowerCase();
}

function findDuplicateEditorGame(draft) {
    return App.games.find(game => {
        if (editingGameId && Number(game.id) === Number(editingGameId))
            return false;

        if (draft.steamAppId && Number(game.steamAppId) === Number(draft.steamAppId))
            return true;

        const exe = normalizedLaunchValue(draft.executablePath);
        const otherExe = normalizedLaunchValue(game.executablePath);
        if (exe && otherExe && exe === otherExe)
            return true;

        const uri = String(draft.launchUri || "").trim().toLowerCase();
        const otherUri = String(game.launchUri || "").trim().toLowerCase();
        return !!uri && !!otherUri && uri === otherUri;
    });
}

function saveGame() {
    collectEditorForm();
    if (!editorDraft) return;

    if (!editorDraft.name) {
        App.toast("Give the item a name first.");
        document.getElementById("game-name")?.focus();
        return;
    }

    if (editorDraft.gameType === "steam" && editorDraft.steamAppId)
        editorDraft.launchUri ||= `steam://rungameid/${editorDraft.steamAppId}`;

    if (editorDraft.gameType === "executable" &&
        !editorDraft.executablePath && !editorDraft.launchUri) {
        App.toast("Choose an executable or launch URI.");
        return;
    }

    const duplicate = findDuplicateEditorGame(editorDraft);
    if (duplicate) {
        App.toast(`${duplicate.name || "This item"} is already in your library.`);
        return;
    }

    App.send({
        type: editingGameId ? "updateGame" : "addGame",
        ...(editingGameId ? { id: editingGameId } : {}),
        ...editorDraft
    });

    App.closeOverlay();
    App.page("library");
}

function deleteCurrentGame() {
    if (!editingGameId) return;
    const game = App.games.find(item => item.id === editingGameId);
    if (!confirm(`Remove ${game?.name || "this item"} from the library?`)) return;
    App.send({ type: "deleteGame", id: editingGameId });
    App.closeOverlay();
    App.page("library");
}

function fileName(path) {
    if (!path) return "No file selected";
    try { const decoded = decodeURIComponent(path); return decoded.split(/[\\/]/).pop() || decoded; }
    catch { return String(path).split(/[\\/]/).pop() || String(path); }
}

window.handleImageSelected = function(message) {
    const field = String(message.field || "");
    if (field === "dashboardBackground") {
        document.dispatchEvent(new CustomEvent("app:image-selected", { detail: message }));
        return;
    }
    if (field.startsWith("navIcon:")) {
        document.dispatchEvent(new CustomEvent("app:nav-icon-selected", { detail: message }));
        return;
    }
    if (field === "profileBadge") {
        document.dispatchEvent(new CustomEvent("app:profile-badge-selected", { detail: message }));
        return;
    }
    if (field === "profileAvatar") {
        document.dispatchEvent(new CustomEvent("app:image-selected", { detail: message }));
        return;
    }
    applyEditorImage(field, message.path || "");
};

document.addEventListener("app:executable-selected", event => {
    if (!editorDraft) return;
    editorDraft.executablePath = event.detail.path || "";
    const input = document.getElementById("game-executable");
    if (input) input.value = editorDraft.executablePath;
    const nameInput = document.getElementById("game-name");
    if (nameInput && !nameInput.value.trim()) {
        const derived = fileName(editorDraft.executablePath).replace(/\.exe$/i, "");
        nameInput.value = derived;
        editorDraft.name = derived;
    }
});

window.openAddGameMenu = openAddGameMenu;
window.openGameEditor = openGameEditor;
window.openSteamGameEditor = openSteamGameEditor;
window.openLauncherImport = openLauncherImport;
window.handleLauncherScanResult = handleLauncherScanResult;
window.importLauncherGame = importLauncherGame;
window.saveGame = saveGame;
window.deleteCurrentGame = deleteCurrentGame;
