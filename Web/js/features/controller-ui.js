function controllerGlyph(button) {
    const style = App.settings.controllerUiStyle === "playstation"
        ? "playstation"
        : "xbox";

    const playstation = {
        a: "cross",
        b: "circle",
        x: "square",
        y: "triangle",
        lb: "l1",
        rb: "r1",
        lt: "l2",
        rt: "r2",
        menu: "options",
        view: "share",
        back: "share"
    };

    const name = style === "playstation"
        ? (playstation[button] || button)
        : button;

    return `./assets/controller/${style}/${name}.png`;
}

function renderControllerHint(button, label) {
    return `
        <span class="controller-hint">
            <img src="${controllerGlyph(button)}" alt="${escapeAttribute(button.toUpperCase())}">
            <span>${escapeHtml(label)}</span>
        </span>
    `;
}

function updateControllerHints() {
    const root = document.getElementById("controller-hints");
    if (!root)
        return;

    const show =
        App.controllerConnected &&
        document.body.dataset.inputMode === "controller";

    root.classList.toggle("visible", show);

    if (!show) {
        root.innerHTML = "";
        return;
    }

    const profileSelector = document.querySelector(".v7-profile-selector-overlay");
    const overlay = document.getElementById("overlay-root")?.innerHTML;
    const guide = document.getElementById("guide-root")?.innerHTML;

    let hints;

    if (profileSelector) {
        hints = [["a", "Select"], ["b", "Close"]];
    } else if (guide) {
        hints = [["lb", "Previous tab"], ["rb", "Next tab"], ["a", "Select"], ["b", "Close"]];
    } else if (overlay) {
        hints = [["a", "Select"], ["b", "Back"]];
    } else if (App.currentPage === "library") {
        hints = [["a", "Open"], ["x", "Edit"], ["y", "Search"], ["menu", "Guide"]];
    } else {
        hints = [["a", "Select"], ["y", "Search"], ["menu", "Guide"]];
    }

    root.innerHTML = hints
        .map(([button, label]) => renderControllerHint(button, label))
        .join("");
}

/*
 * V7 controller router.
 * Guide and profile selector are modal surfaces: while either is open, controller
 * input never reaches dashboard page switching. LB/RB belongs to Guide tabs.
 */
function handleControllerButton(button) {
    window.setInputMode?.("controller");

    const profileSelectorOpen =
        !!document.querySelector(".v7-profile-selector-overlay");

    if (profileSelectorOpen) {
        switch (button) {
            case "UP":
            case "DOWN":
            case "LEFT":
            case "RIGHT":
                moveSpatialFocus(button);
                break;
            case "A":
                activateFocused();
                break;
            case "B":
                XSDBProfileSelector.close();
                break;
        }

        updateControllerHints();
        return;
    }

    const guideOpen =
        !!document.getElementById("guide-root")?.innerHTML;

    if (guideOpen) {
        switch (button) {
            case "UP":
            case "DOWN":
            case "LEFT":
            case "RIGHT":
                moveSpatialFocus(button);
                break;
            case "A":
                activateFocused();
                break;
            case "B":
            case "GUIDE":
            case "START":
                closeGuide();
                break;
            case "LB":
                guideCycleTab(-1);
                break;
            case "RB":
                guideCycleTab(1);
                break;
            case "LT":
                document.querySelector(".v7-guide-body")?.scrollBy({ top: -260, behavior: "smooth" });
                break;
            case "RT":
                document.querySelector(".v7-guide-body")?.scrollBy({ top: 260, behavior: "smooth" });
                break;
        }

        updateControllerHints();
        return;
    }

    switch (button) {
        case "UP":
        case "DOWN":
        case "LEFT":
        case "RIGHT":
            moveSpatialFocus(button);
            break;
        case "A":
            activateFocused();
            break;
        case "B":
            if (!closeTopLayer() && App.currentPage !== "home")
                App.page("home");
            break;
        case "X":
            editFocusedGame();
            break;
        case "Y":
            App.page("library");
            setTimeout(() => document.getElementById("library-search")?.focus(), 70);
            break;
        case "GUIDE":
        case "START":
            toggleGuide();
            break;
        case "BACK":
            App.page("library");
            break;
        case "LB":
            cyclePrimaryPage(-1);
            break;
        case "RB":
            cyclePrimaryPage(1);
            break;
        case "LT":
            scrollCurrentPage(-1);
            break;
        case "RT":
            scrollCurrentPage(1);
            break;
    }

    updateControllerHints();
}

window.controllerGlyph = controllerGlyph;
window.updateControllerHints = updateControllerHints;
window.handleControllerButton = handleControllerButton;
