const XSDBProfileSelector = {
    storageKey: "xsdb.profiles.v7",
    profiles: [],
    selectedId: null,
    nativeReady: false,
    settingsReady: false,
    startupShown: false,

    load() {
        try {
            const saved = JSON.parse(localStorage.getItem(this.storageKey) || "{}");
            this.profiles = Array.isArray(saved.profiles) ? saved.profiles : [];
            this.selectedId = saved.selectedId || null;
        } catch {
            this.profiles = [];
            this.selectedId = null;
        }
    },

    save() {
        localStorage.setItem(this.storageKey, JSON.stringify({
            selectedId: this.selectedId,
            profiles: this.profiles
        }));
    },

    makeId() {
        return crypto?.randomUUID?.() ||
            `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    },

    normalize(profile = {}) {
        return {
            id: profile.id || this.makeId(),
            name: profile.name || "User",
            gamertag: profile.gamertag || profile.name || "User",
            avatar: profile.avatar || "",
            bio: profile.bio || "Ready to play.",
            location: profile.location || "Home",
            status: profile.status || "Online",
            theme: profile.theme || "nebula-purple",
            tags: Array.isArray(profile.tags) ? profile.tags.slice(0, 6) : []
        };
    },

    syncNative(profile) {
        if (!profile)
            return;

        this.nativeReady = true;

        if (!this.profiles.length) {
            const first = this.normalize(profile);
            this.profiles.push(first);
            this.selectedId = first.id;
            this.save();
        } else {
            let selected = this.profiles.find(item => item.id === this.selectedId) ||
                this.profiles[0];

            this.selectedId = selected.id;

            Object.assign(selected, this.normalize({
                ...selected,
                ...profile,
                id: selected.id
            }));

            this.save();
        }

        this.maybeShowStartup();
    },

    setSettingsReady() {
        this.settingsReady = true;
        this.maybeShowStartup();
    },

    maybeShowStartup() {
        if (this.startupShown ||
            !this.nativeReady ||
            !this.settingsReady ||
            App.settings.showProfileSelectorOnStartup === false) {
            return;
        }

        this.startupShown = true;
        setTimeout(() => this.open(false), 120);
    },

    open(force = true) {
        if (!force && App.settings.showProfileSelectorOnStartup === false)
            return;

        document.body.classList.add("profile-selecting");

        const cards = this.profiles.map(profile => {
            const avatar = profile.avatar
                ? `background-image:url('${escapeAttribute(profile.avatar)}')`
                : "";

            return `
                <button class="v7-profile-choice focusable"
                        type="button"
                        onclick="XSDBProfileSelector.select('${profile.id}')"
                        oncontextmenu="event.preventDefault();XSDBProfileSelector.remove('${profile.id}')">
                    <div class="v7-profile-choice-avatar" style="${avatar}">
                        ${profile.avatar ? "" : escapeHtml((profile.name || "U")[0].toUpperCase())}
                    </div>
                    <strong>${escapeHtml(profile.name)}</strong>
                    <span>@${escapeHtml(profile.gamertag || profile.name)}</span>
                </button>
            `;
        }).join("");

        App.showOverlay(`
            <div class="v7-profile-selector-overlay">
                <div class="v7-profile-selector-content">
                    <h1>Who's playing today?</h1>

                    <div class="v7-profile-selector-list">
                        <button class="v7-profile-choice v7-profile-choice-add focusable"
                                type="button"
                                onclick="XSDBProfileSelector.create()">
                            <div class="v7-profile-choice-avatar">+</div>
                            <strong>Add new</strong>
                            <span>Create a local profile</span>
                        </button>

                        ${cards}
                    </div>

                    <div class="v7-profile-selector-hint">
                        D-pad / left stick to move · A to select · B to close
                    </div>
                </div>
            </div>
        `);

        /* overlay-root is already the active navigation root. */
        setTimeout(() => {
            refreshSpatialFocus(true);
            updateControllerHints?.();
        }, 35);
    },

    close() {
        document.body.classList.remove("profile-selecting");
        App.closeOverlay();
    },

    select(id) {
        const profile = this.profiles.find(item => item.id === id);
        if (!profile)
            return;

        this.selectedId = profile.id;
        this.save();

        App.profile = { ...profile };
        renderProfileHeader();

        App.send({
            type: "saveProfile",
            name: profile.name,
            gamertag: profile.gamertag,
            avatar: profile.avatar,
            bio: profile.bio,
            location: profile.location,
            status: profile.status,
            theme: profile.theme,
            tags: profile.tags || []
        });

        this.close();

        if (App.currentPage === "profile")
            window.renderProfilePage?.();
    },

    create() {
        const name = prompt("Profile name");
        if (!name?.trim())
            return;

        const clean = name.trim().slice(0, 32);
        const profile = this.normalize({
            name: clean,
            gamertag: clean,
            tags: []
        });

        this.profiles.push(profile);
        this.selectedId = profile.id;
        this.save();
        this.select(profile.id);
    },

    remove(id) {
        if (this.profiles.length <= 1) {
            App.toast("At least one profile is required.");
            return;
        }

        const target = this.profiles.find(item => item.id === id);
        if (!target)
            return;

        if (!confirm(`Remove ${target.name} from the profile selector?`))
            return;

        this.profiles = this.profiles.filter(item => item.id !== id);

        if (this.selectedId === id)
            this.selectedId = this.profiles[0]?.id || null;

        this.save();
        this.open(true);
    },

    syncEditedNativeProfile(profile) {
        const selected = this.profiles.find(item => item.id === this.selectedId);
        if (!selected || !profile)
            return;

        Object.assign(selected, this.normalize({
            ...selected,
            ...profile,
            id: selected.id
        }));

        this.save();
    }
};

XSDBProfileSelector.load();

const baseCloseOverlay = App.closeOverlay.bind(App);
App.closeOverlay = function() {
    document.body.classList.remove("profile-selecting");
    baseCloseOverlay();
};

window.XSDBProfileSelector = XSDBProfileSelector;

window.chrome?.webview?.addEventListener("message", event => {
    const message = event.data || {};

    if (message.type === "profileUpdated") {
        XSDBProfileSelector.syncNative(message.profile);
        XSDBProfileSelector.syncEditedNativeProfile(message.profile);
    }

    if (message.type === "settingsUpdated")
        XSDBProfileSelector.setSettingsReady();
});
