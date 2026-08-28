/*
    Controller hint format

    Use Segoe Fluent Icons HTML entities directly:

    { icon: "&#xF093;", label: "Select" }
    { icon: "&#xF10C;", label: "Previous" }

    Useful controller glyphs in Segoe Fluent Icons:
    F093 = ButtonA
    F094 = ButtonB
    F095 = ButtonY
    F096 = ButtonX
    F10A = TriggerLeft
    F10B = TriggerRight
    F10C = BumperLeft
    F10D = BumperRight
    F10E = Dpad
*/

function renderControllerHint(hint) {
    const icon = String(hint?.icon || "");
    const label = String(hint?.label || "");

    return `
        <span class="controller-hint">
            <span class="controller-font-button controller-font-button-glyph fluent-icon"
                  aria-hidden="true">${icon}</span>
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

    const profileSelector =
        document.querySelector(".v7-profile-selector-overlay");

    const overlay =
        !!document.getElementById("overlay-root")?.childElementCount;

    const guide =
        !!document.getElementById("guide-root")?.childElementCount;

    let hints;

    if (profileSelector) {
        hints = [
            { icon: "&#xF093;", label: "Select" },
            { icon: "&#xF094;", label: "Close" }
        ];
    } else if (guide) {
        hints = [
            { icon: "&#xF10C;", label: "Previous tab" },
            { icon: "&#xF10D;", label: "Next tab" },
            { icon: "&#xF10A;", label: "Scroll up" },
            { icon: "&#xF10B;", label: "Scroll down" },
            { icon: "&#xEECA;", label: "Select" },
            { icon: "&#xF094;", label: "Close" }
        ];
    } else if (overlay) {
        hints = [
            { icon: "&#xF093;", label: "Select" },
            { icon: "&#xF10A;", label: "Scroll up" },
            { icon: "&#xF10B;", label: "Scroll down" },
            { icon: "&#xF094;", label: "Back" }
        ];
    } else if (App.currentPage === "library") {
        hints = [
            { icon: "&#xF093;", label: "Open" },
            { icon: "&#xF096;", label: "Edit" },
            { icon: "&#xF095;", label: "Search" },
            { icon: "&#xF10A;", label: "Scroll up" },
            { icon: "&#xF10B;", label: "Scroll down" },
            { icon: "&#xEDE3;", label: "Guide" }
        ];
    } else {
        hints = [
            { icon: "&#xF093;", label: "Select" },
            { icon: "&#xF10A;", label: "Scroll up" },
            { icon: "&#xF10B;", label: "Scroll down" },
            { icon: "&#xF10C;", label: "Previous" },
            { icon: "&#xEECA;", label: "Next" },
            { icon: "&#xEDE3;", label: "Guide" }
        ];
    }

    root.innerHTML =
        hints.map(renderControllerHint).join("");
}

function handleControllerButton(button) {
    window.setInputMode?.("controller");

    document.dispatchEvent(
        new CustomEvent("app:controller-button", {
            detail: button
        })
    );

    const profileSelectorOpen =
        !!document.querySelector(".v7-profile-selector-overlay");

    if (profileSelectorOpen) {
        if (["UP", "DOWN", "LEFT", "RIGHT"].includes(button))
            moveSpatialFocus(button, { keepMode: true });
        else if (button === "A")
            activateFocused();
        else if (button === "B")
            XSDBProfileSelector.close();

        updateControllerHints();
        return;
    }

    const guideOpen =
        !!document.getElementById("guide-root")?.childElementCount;

    if (guideOpen) {
        switch (button) {
            case "UP":
            case "DOWN":
            case "LEFT":
            case "RIGHT":
                moveSpatialFocus(button, { keepMode: true });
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
                scrollFocusedRegion(-1, .72);
                break;

            case "RT":
                scrollFocusedRegion(1, .72);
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
            moveSpatialFocus(button, { keepMode: true });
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

            setTimeout(() => {
                const search =
                    document.getElementById("library-search");

                search?.focus();

                if (search)
                    window.setFocused?.(search);
            }, 70);
            break;

        case "GUIDE":
            toggleGuide();
            break;

        case "START":
            App.page("settings");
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
            scrollFocusedRegion(-1, .72);
            break;

        case "RT":
            scrollFocusedRegion(1, .72);
            break;
    }

    updateControllerHints();
}

window.renderControllerHint = renderControllerHint;
window.updateControllerHints = updateControllerHints;
window.handleControllerButton = handleControllerButton;
