let profileBadgeDraft = [];
let profileTab = "welcome";

function normalizedProfileBadges(profile = App.profile || {}) {
    const badges = Array.isArray(profile.badges)
        ? profile.badges.map(item => ({
            type: item?.type === "image" ? "image" : "text",
            text: String(item?.text || "").trim(),
            image: String(item?.image || item?.imagePath || "").trim()
        })).filter(item => item.type === "image" ? item.image : item.text)
        : [];

    if (badges.length)
        return badges;

    return (Array.isArray(profile.tags) ? profile.tags : [])
        .map(text => ({ type: "text", text: String(text || "").trim(), image: "" }))
        .filter(item => item.text);
}

function renderProfileBadges(profile = App.profile || {}) {
    const badges = normalizedProfileBadges(profile);

    if (!badges.length)
        return `<span class="xbox-profile-no-tags">No profile tags</span>`;

    return badges.map(badge =>
        badge.type === "image"
            ? `<span class="xbox-profile-tag image"><img src="${escapeAttribute(badge.image)}" alt="Profile badge"></span>`
            : `<span class="xbox-profile-tag text">${escapeHtml(badge.text)}</span>`
    ).join("");
}

function setProfileTab(tab) {
    profileTab = ["welcome", "social", "gaming"].includes(tab) ? tab : "welcome";
    renderProfilePage();
}

function renderProfilePage() {
    if (App.currentPage !== "profile")
        return;

    const root = document.getElementById("page-root");
    const profile = App.profile || {};

    root.innerHTML = `
        <section class="xbox-profile-page">
            <div class="xbox-profile-background"
                 style="${profile.theme ? `background-image:url('./assets/wallpapers/${escapeAttribute(profile.theme)}.png')` : ""}">
            </div>

            <div class="xbox-profile-layer">
                <nav class="xbox-profile-tabs" aria-label="Profile sections">
                    ${[
                        ["welcome", "Welcome"],
                        ["social", "Social"],
                        ["gaming", "Gaming"]
                    ].map(([id, label]) => `
                        <button class="xbox-profile-tab focusable ${profileTab === id ? "active" : ""}"
                                type="button"
                                onclick="setProfileTab('${id}')">
                            ${label}
                        </button>
                    `).join("")}
                </nav>

                ${renderProfileTab(profile)}
            </div>
        </section>
    `;

    setTimeout(() => refreshSpatialFocus(true), 28);
}

function renderProfileTab(profile) {
    if (profileTab === "social")
        return renderProfileSocial(profile);

    if (profileTab === "gaming")
        return renderProfileGaming(profile);

    return renderProfileWelcome(profile);
}

function renderProfileWelcome(profile) {
    const activity = App.activity || {};
    const gamerscore = Number(profile.gamerscore || 0);
    const achievements = Number(profile.achievementCount || 0);

    return `
        <div class="xbox-profile-scroll">
            <div class="xbox-profile-welcome">
                <section class="xbox-profile-identity">
                    <div class="xbox-profile-small-name">
                        <span>${escapeHtml(profile.name || "User")}</span>
                        <span class="xbox-profile-score-inline">
                            <span class="fluent-icon">&#xE734;</span>
                            ${gamerscore.toLocaleString()}
                        </span>
                    </div>

                    <h1>${escapeHtml(profile.gamertag || profile.name || "User")}</h1>

                    <div class="xbox-profile-home-label">${escapeHtml(profile.location || "Home")}</div>

                    <div class="xbox-profile-social-counts">
                        <div><span>Followers</span><strong>0</strong></div>
                        <div><span>Friends</span><strong>0</strong></div>
                    </div>

                    <div class="xbox-profile-tags">${renderProfileBadges(profile)}</div>

                    <div class="xbox-profile-local-stats">
                        <div>
                            <span class="fluent-icon">&#xE734;</span>
                            <span><strong>${gamerscore.toLocaleString()}</strong><small>Gamerscore</small></span>
                        </div>
                        <div>
                            <span class="fluent-icon">&#xE735;</span>
                            <span><strong>${achievements.toLocaleString()}</strong><small>Achievements</small></span>
                        </div>
                    </div>
                </section>

                <section class="xbox-profile-avatar-column">
                    <div class="xbox-profile-avatar-large"
                         style="${profile.avatar ? `background-image:url('${escapeAttribute(profile.avatar)}')` : ""}">
                        ${profile.avatar ? "" : escapeHtml((profile.name || "U")[0].toUpperCase())}
                    </div>
                    <div class="xbox-profile-playing ${activity.isPlaying ? "visible" : ""}">
                        ${activity.isPlaying ? `Playing ${escapeHtml(activity.gameName || "a game")}` : ""}
                    </div>
                </section>

                <section class="xbox-profile-actions">
                    <button class="xbox-profile-menu focusable"
                            type="button"
                            onclick="toggleProfileStatus()">
                        <span>${escapeHtml(profile.status || "Online")}</span>
                        <span class="fluent-icon">&#xE70D;</span>
                    </button>
                    <button class="xbox-profile-menu focusable"
                            type="button"
                            onclick="openProfileEditor()">
                        <span>Customise profile</span>
                    </button>
                    <button class="xbox-profile-menu focusable"
                            type="button"
                            onclick="openProfilePrivacyPreview()">
                        <span>Privacy settings</span>
                    </button>
                    <button class="xbox-profile-menu focusable"
                            type="button"
                            onclick="XSDBProfileSelector.open(true)">
                        <span>Switch profile</span>
                    </button>
                </section>
            </div>

            ${renderProfileRecentActivity()}
        </div>
    `;
}

function renderProfileSocial(profile) {
    return `
        <div class="xbox-profile-scroll">
            <div class="xbox-profile-section-page">
                <div class="xbox-profile-section-title">
                    <span>Social</span>
                    <h1>${escapeHtml(profile.gamertag || profile.name || "User")}</h1>
                    <p>Local profile preview. Friends and followers are not connected to an Xbox account.</p>
                </div>

                <div class="xbox-profile-social-grid">
                    <button class="xbox-profile-social-card focusable" type="button">
                        <span class="fluent-icon">&#xE716;</span>
                        <strong>Friends</strong>
                        <small>0 people</small>
                    </button>
                    <button class="xbox-profile-social-card focusable" type="button">
                        <span class="fluent-icon">&#xE8FA;</span>
                        <strong>Followers</strong>
                        <small>0 people</small>
                    </button>
                    <button class="xbox-profile-social-card focusable" type="button" onclick="openProfileEditor()">
                        <span class="fluent-icon">&#xE70F;</span>
                        <strong>Profile tags</strong>
                        <small>${normalizedProfileBadges(profile).length} configured</small>
                    </button>
                </div>

                <div class="xbox-profile-wide-panel">
                    <h2>About</h2>
                    <p>${escapeHtml(profile.bio || "Ready to play.")}</p>
                    <span>${escapeHtml(profile.location || "Home")} · ${escapeHtml(profile.status || "Online")}</span>
                </div>
            </div>
        </div>
    `;
}

function renderProfileGaming(profile) {
    const recent = App.games.filter(game => game.lastPlayed).slice(0, 8);

    return `
        <div class="xbox-profile-scroll">
            <div class="xbox-profile-section-page">
                <div class="xbox-profile-section-title">
                    <span>Gaming</span>
                    <h1>Gaming activity</h1>
                    <p>Gamerscore and achievement totals below are local display values configured by the user.</p>
                </div>

                <div class="xbox-profile-gaming-stats">
                    <div class="xbox-profile-gaming-stat">
                        <span class="fluent-icon">&#xE734;</span>
                        <strong>${Number(profile.gamerscore || 0).toLocaleString()}</strong>
                        <small>Gamerscore</small>
                    </div>
                    <div class="xbox-profile-gaming-stat">
                        <span class="fluent-icon">&#xE735;</span>
                        <strong>${Number(profile.achievementCount || 0).toLocaleString()}</strong>
                        <small>Achievements</small>
                    </div>
                    <div class="xbox-profile-gaming-stat">
                        <span class="fluent-icon">&#xE7FC;</span>
                        <strong>${App.games.length}</strong>
                        <small>Library items</small>
                    </div>
                </div>

                <h2 class="xbox-profile-subtitle">Recent games</h2>
                <div class="xbox-profile-recent-grid">
                    ${recent.length ? recent.map(renderProfileRecentCard).join("") : `
                        <button class="xbox-profile-recent-empty focusable" type="button" onclick="App.page('library')">
                            <span class="fluent-icon">&#xE8F1;</span>
                            <strong>No recent activity yet</strong>
                            <small>Open My games & apps</small>
                        </button>
                    `}
                </div>
            </div>
        </div>
    `;
}

function renderProfileRecentActivity() {
    const recent = App.games.filter(game => game.lastPlayed).slice(0, 5);

    return `
        <section class="xbox-profile-recent">
            <div class="xbox-profile-recent-heading">
                <h2>Recent activity</h2>
                <button class="xbox-profile-link focusable" type="button" onclick="setProfileTab('gaming')">See all</button>
            </div>
            <div class="xbox-profile-recent-row">
                ${recent.length
                    ? recent.map(renderProfileRecentCard).join("")
                    : `<button class="xbox-profile-recent-empty focusable" type="button" onclick="App.page('library')">
                        <span class="fluent-icon">&#xE8F1;</span>
                        <strong>Your recent games will appear here</strong>
                        <small>Open your library</small>
                    </button>`}
            </div>
        </section>
    `;
}

function renderProfileRecentCard(game) {
    const cover = game.cover || game.icon || "";
    return `
        <button class="xbox-profile-recent-card focusable"
                type="button"
                onclick="App.page('library')">
            <div class="xbox-profile-recent-art"
                 style="${cover ? `background-image:url('${escapeAttribute(cover)}')` : ""}">
                ${cover ? "" : `<span class="fluent-icon">&#xE7FC;</span>`}
            </div>
            <strong>${escapeHtml(game.name || "Game")}</strong>
            <small>${escapeHtml(formatLastPlayed(game.lastPlayed))}</small>
        </button>
    `;
}

function toggleProfileStatus() {
    const profile = App.profile || {};
    const current = String(profile.status || "Online").toLowerCase();
    const next = current === "online" ? "Offline" : "Online";
    saveProfileSnapshot({ status: next });
}

function saveProfileSnapshot(overrides = {}) {
    const profile = App.profile || {};
    const badges = normalizedProfileBadges(profile);

    App.send({
        type: "saveProfile",
        name: overrides.name ?? profile.name ?? "User",
        gamertag: overrides.gamertag ?? profile.gamertag ?? profile.name ?? "User",
        gamerscore: Number(overrides.gamerscore ?? profile.gamerscore ?? 0),
        achievementCount: Number(overrides.achievementCount ?? profile.achievementCount ?? 0),
        status: overrides.status ?? profile.status ?? "Online",
        location: overrides.location ?? profile.location ?? "Home",
        bio: overrides.bio ?? profile.bio ?? "",
        avatar: overrides.avatar ?? profile.avatar ?? "",
        theme: overrides.theme ?? profile.theme ?? "nebula-purple",
        tags: badges.filter(item => item.type === "text").map(item => item.text),
        badges
    });

    App.toast(`Status: ${overrides.status || profile.status || "Online"}`);
}

function openProfilePrivacyPreview() {
    App.showOverlay(`
        <div class="overlay" onclick="overlayBackdropClose(event)">
            <div class="panel compact" onclick="event.stopPropagation()">
                <div class="panel-header">
                    <div>
                        <h2>Privacy settings</h2>
                        <p>XSDB local profile</p>
                    </div>
                    <button class="close-button focusable" onclick="App.closeOverlay()">
                        <img src="./assets/icons/close.png" alt="Close">
                    </button>
                </div>
                <div class="panel-body">
                    <div class="empty-state">
                        <div>
                            <span class="fluent-icon" style="font-size:36px">&#xE72E;</span>
                            <strong style="display:block;color:#fff;margin-top:10px">No Xbox account is connected</strong>
                            <span style="display:block;margin-top:5px">
                                XSDB profile data, fake Gamerscore and custom tags are stored locally.
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `);
}

function openProfileEditor() {
    const profile = App.profile || {};
    profileBadgeDraft = normalizedProfileBadges(profile).slice(0, 12);

    App.showOverlay(`
        <div class="overlay" onclick="overlayBackdropClose(event)">
            <div class="panel" onclick="event.stopPropagation()">
                <div class="panel-header">
                    <div>
                        <h2>Customise profile</h2>
                        <p>Local identity, image/text tags and display-only gaming stats.</p>
                    </div>
                    <button class="close-button focusable" onclick="App.closeOverlay()">
                        <img src="./assets/icons/close.png" alt="Close">
                    </button>
                </div>

                <div class="panel-body">
                    <div class="form-grid">
                        <div class="form-group">
                            <label>Display name</label>
                            <input id="profile-edit-name" class="text-input focusable" maxlength="40" value="${escapeAttribute(profile.name || "User")}">
                        </div>
                        <div class="form-group">
                            <label>Gamertag</label>
                            <input id="profile-edit-gamertag" class="text-input focusable" maxlength="40" value="${escapeAttribute(profile.gamertag || profile.name || "User")}">
                        </div>

                        <div class="form-group">
                            <label>Fake Gamerscore</label>
                            <input id="profile-edit-gamerscore" class="text-input focusable" type="number" min="0" max="9999999" value="${Number(profile.gamerscore || 0)}">
                        </div>
                        <div class="form-group">
                            <label>Fake achievements</label>
                            <input id="profile-edit-achievements" class="text-input focusable" type="number" min="0" max="999999" value="${Number(profile.achievementCount || 0)}">
                        </div>

                        <div class="form-group">
                            <label>Status</label>
                            <input id="profile-edit-status" class="text-input focusable" maxlength="30" value="${escapeAttribute(profile.status || "Online")}">
                        </div>
                        <div class="form-group">
                            <label>Location</label>
                            <input id="profile-edit-location" class="text-input focusable" maxlength="50" value="${escapeAttribute(profile.location || "Home")}">
                        </div>

                        <div class="form-group">
                            <label>Profile background</label>
                            <select id="profile-edit-theme" class="select-input focusable">
                                ${[
                                    ["nebula-purple","Nebula"],
                                    ["xbox-green","Green Flow"],
                                    ["midnight-blue","Midnight"],
                                    ["sunset","Sunset"],
                                    ["carbon","Carbon"],
                                    ["og","OG"],
                                    ["fullpower","Full Power"],
                                    ["newgen","New Generation"],
                                    ["blocks","World Made of Blocks"],
                                    ["rad","Fallout"],
                                    ["halo","Master Chief"]
                                ].map(([id,label]) => `<option value="${id}" ${profile.theme === id ? "selected" : ""}>${label}</option>`).join("")}
                            </select>
                        </div>

                        <div class="form-group full">
                            <label>Bio</label>
                            <textarea id="profile-edit-bio" class="text-area focusable" maxlength="180">${escapeHtml(profile.bio || "")}</textarea>
                        </div>

                        <div class="form-group full">
                            <label>Profile tags</label>
                            <div class="xbox-profile-badge-editor-toolbar">
                                <input id="profile-new-text-badge" class="text-input focusable" maxlength="20" placeholder="Text tag, e.g. BETA">
                                <button class="action focusable" onclick="addTextProfileBadge()">Add text tag</button>
                                <button class="action focusable" onclick="chooseProfileImageBadge()">Add image tag</button>
                            </div>

                            <div class="xbox-profile-badge-presets">
                                ${["ULTIMATE","DEV","BETA","FOUNDER"].map(tag => `
                                    <button class="xbox-profile-badge-preset focusable"
                                            onclick="addPresetProfileBadge('${tag}')">
                                        ${tag}
                                    </button>
                                `).join("")}
                            </div>

                            <div id="profile-badge-editor-list" class="xbox-profile-badge-editor-list"></div>
                            <span class="preview-caption">
                                Image tags are user-supplied local artwork. Text tags are rendered by XSDB.
                                Fake stats never modify a real Xbox account.
                            </span>
                        </div>

                        <div class="form-group full">
                            <label>Gamerpic</label>
                            <button class="action with-icon focusable"
                                    onclick="App.send({type:'selectImage',field:'profileAvatar'})">
                                <img src="./assets/icons/profile.png" alt="">
                                Choose image
                            </button>
                            <input id="profile-edit-avatar" type="hidden" value="${escapeAttribute(profile.avatar || "")}">
                        </div>
                    </div>

                    <div class="action-row">
                        <button class="action focusable" onclick="App.closeOverlay()">Cancel</button>
                        <button class="action primary focusable" onclick="saveProfileEditor()">Save profile</button>
                    </div>
                </div>
            </div>
        </div>
    `);

    renderProfileBadgeEditorList();
}

function renderProfileBadgeEditorList() {
    const root = document.getElementById("profile-badge-editor-list");
    if (!root)
        return;

    root.innerHTML = profileBadgeDraft.length
        ? profileBadgeDraft.map((badge,index) => `
            <div class="xbox-profile-badge-editor-item">
                <span>
                    ${badge.type === "image"
                        ? `<img src="${escapeAttribute(badge.image)}" alt="">`
                        : `<strong>${escapeHtml(badge.text)}</strong>`}
                </span>
                <small>${badge.type === "image" ? "Image tag" : "Text tag"}</small>
                <button class="square-button focusable"
                        onclick="removeProfileBadge(${index})"
                        aria-label="Remove">
                    <img src="./assets/icons/trash.png" alt="">
                </button>
            </div>
        `).join("")
        : `<span class="preview-caption">No tags added yet.</span>`;
}

function addTextProfileBadge() {
    const input = document.getElementById("profile-new-text-badge");
    const text = String(input?.value || "").trim().slice(0,20);

    if (!text)
        return;

    if (profileBadgeDraft.length >= 12) {
        App.toast("Maximum of 12 profile tags.");
        return;
    }

    profileBadgeDraft.push({ type:"text", text, image:"" });
    if (input)
        input.value = "";

    renderProfileBadgeEditorList();
}

function addPresetProfileBadge(text) {
    if (profileBadgeDraft.some(item =>
        item.type === "text" &&
        item.text.toLowerCase() === String(text).toLowerCase()))
        return;

    if (profileBadgeDraft.length >= 12)
        return;

    profileBadgeDraft.push({ type:"text", text, image:"" });
    renderProfileBadgeEditorList();
}

function chooseProfileImageBadge() {
    if (profileBadgeDraft.length >= 12) {
        App.toast("Maximum of 12 profile tags.");
        return;
    }

    App.send({ type:"selectImage", field:"profileBadge" });
}

function removeProfileBadge(index) {
    profileBadgeDraft.splice(index,1);
    renderProfileBadgeEditorList();
}

function saveProfileEditor() {
    const get = id => document.getElementById(id)?.value ?? "";
    const textTags = profileBadgeDraft
        .filter(item => item.type === "text")
        .map(item => item.text);

    App.send({
        type:"saveProfile",
        name:get("profile-edit-name").trim() || "User",
        gamertag:get("profile-edit-gamertag").trim() || get("profile-edit-name").trim() || "User",
        gamerscore:Math.max(0,Number(get("profile-edit-gamerscore") || 0)),
        achievementCount:Math.max(0,Number(get("profile-edit-achievements") || 0)),
        status:get("profile-edit-status").trim() || "Online",
        location:get("profile-edit-location").trim() || "Home",
        bio:get("profile-edit-bio"),
        avatar:get("profile-edit-avatar"),
        theme:get("profile-edit-theme") || App.profile?.theme || "nebula-purple",
        tags:textTags,
        badges:profileBadgeDraft
    });

    App.closeOverlay();
}

document.addEventListener("app:profile-badge-selected", event => {
    const path = String(event.detail?.path || "").trim();

    if (!path || profileBadgeDraft.length >= 12)
        return;

    profileBadgeDraft.push({ type:"image", text:"", image:path });
    renderProfileBadgeEditorList();
});

document.addEventListener("app:image-selected", event => {
    if (event.detail?.field !== "profileAvatar")
        return;

    const input = document.getElementById("profile-edit-avatar");
    if (input)
        input.value = event.detail.path || "";
});

window.renderProfilePage = renderProfilePage;
window.setProfileTab = setProfileTab;
window.openProfileEditor = openProfileEditor;
window.openProfilePrivacyPreview = openProfilePrivacyPreview;
window.toggleProfileStatus = toggleProfileStatus;
window.addTextProfileBadge = addTextProfileBadge;
window.addPresetProfileBadge = addPresetProfileBadge;
window.chooseProfileImageBadge = chooseProfileImageBadge;
window.removeProfileBadge = removeProfileBadge;
window.saveProfileEditor = saveProfileEditor;

document.addEventListener("app:page", event => {
    if (event.detail === "profile")
        renderProfilePage();
});
