let focusedElement = null;
let inputMode = "pointer";
let lastPointerX = null;
let lastPointerY = null;
let pendingFocusRetry = null;

const INTERACTIVE_SELECTOR = [
    ".focusable",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[role='button']",
    "[tabindex]:not([tabindex='-1'])",
    ".game-card",
    ".library-card",
    ".library-nav-button",
    ".v7-library-nav-button",
    ".guide-action",
    ".guide-tab",
    ".source-card",
    ".steam-item",
    ".launcher-import-item",
].join(",");

function setInputMode(mode) {
    if (!["pointer", "keyboard", "controller"].includes(mode))
        return;

    inputMode = mode;
    document.body.dataset.inputMode = mode;

    if (mode === "pointer") {
        document.querySelectorAll(".focused")
            .forEach(element => element.classList.remove("focused"));
    } else {
        refreshSpatialFocus(false);
    }

    window.updateControllerHints?.();
}

function activeFocusRoot() {
    const profileSelector = document.querySelector(".v7-profile-selector-overlay");
    if (profileSelector)
        return profileSelector;

    const overlayRoot = document.getElementById("overlay-root");
    if (overlayRoot?.childElementCount)
        return overlayRoot;

    const guideRoot = document.getElementById("guide-root");
    if (guideRoot?.childElementCount)
        return guideRoot;

    return document.getElementById("app") || document.body;
}

function isElementVisible(element) {
    if (!element || !document.body.contains(element) || element.disabled)
        return false;

    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();

    return style.display !== "none" &&
           style.visibility !== "hidden" &&
           style.pointerEvents !== "none" &&
           Number(style.opacity || 1) > 0.01 &&
           rect.width > 0 && rect.height > 0;
}

function focusables() {
    const root = activeFocusRoot();
    if (!root)
        return [];

    const unique = new Set();
    const items = [];

    root.querySelectorAll(INTERACTIVE_SELECTOR).forEach(element => {
        if (unique.has(element) || !isElementVisible(element))
            return;

        unique.add(element);
        items.push(element);
    });

    return items;
}

function scrollBehavior() {
    return App.settings?.reducedMotion ? "auto" : "smooth";
}

function isScrollable(element) {
    if (!element || element === document.body || element === document.documentElement)
        return false;

    const style = getComputedStyle(element);
    const vertical = /(auto|scroll|overlay)/.test(style.overflowY);
    const horizontal = /(auto|scroll|overlay)/.test(style.overflowX);

    return (vertical && element.scrollHeight > element.clientHeight + 2) ||
           (horizontal && element.scrollWidth > element.clientWidth + 2);
}

function scrollableAncestors(element) {
    const result = [];
    let current = element?.parentElement;

    while (current && current !== document.body) {
        if (isScrollable(current))
            result.push(current);
        current = current.parentElement;
    }

    return result;
}

function nearestScrollable(element) {
    return scrollableAncestors(element)[0] ||
        document.querySelector(
            ".v7-guide-body, .library-content, .v7-library-main, .settings-content, .xbox-profile-scroll, .page, .panel"
        );
}

function ensureElementVisible(element) {
    if (!element)
        return;

    const margin = 28;

    for (const container of scrollableAncestors(element)) {
        const itemRect = element.getBoundingClientRect();
        const box = container.getBoundingClientRect();
        let top = 0;
        let left = 0;

        if (itemRect.top < box.top + margin)
            top = itemRect.top - box.top - margin;
        else if (itemRect.bottom > box.bottom - margin)
            top = itemRect.bottom - box.bottom + margin;

        if (itemRect.left < box.left + margin)
            left = itemRect.left - box.left - margin;
        else if (itemRect.right > box.right - margin)
            left = itemRect.right - box.right + margin;

        if (top || left) {
            container.scrollBy({ top, left, behavior: scrollBehavior() });
        }
    }

    // Some system pages use nested flex layouts whose overflow style changes
    // at responsive breakpoints. scrollIntoView is a safe final fallback and
    // prevents controller focus from landing on an off-screen control.
    const rect = element.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight ||
        rect.left < 0 || rect.right > window.innerWidth) {
        try {
            element.scrollIntoView({
                block: "nearest",
                inline: "nearest",
                behavior: scrollBehavior()
            });
        } catch {
            element.scrollIntoView?.();
        }
    }
}

function setFocused(element, options = {}) {
    if (!element || !isElementVisible(element))
        return;

    document.querySelectorAll(".focused")
        .forEach(item => item.classList.remove("focused"));

    focusedElement = element;

    if (inputMode !== "pointer")
        element.classList.add("focused");

    if (["BUTTON", "INPUT", "SELECT", "TEXTAREA"].includes(element.tagName)) {
        try {
            element.focus({ preventScroll: true });
        } catch {
            element.focus?.();
        }
    }

    if (!options.noScroll)
        ensureElementVisible(element);

    const gameId = Number(element.dataset.gameId || 0);
    if (gameId > 0 && App.currentPage === "home")
        App.focusGame(gameId);
    else if (App.currentPage === "home")
        App.clearGameFocus();
}

function elementCenter(element) {
    const rect = element.getBoundingClientRect();
    return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        rect
    };
}

function changeNativeControl(direction) {
    const element = focusedElement;
    if (!element)
        return false;

    if (element.tagName === "INPUT" && element.type === "range" &&
        ["LEFT", "RIGHT", "UP", "DOWN"].includes(direction)) {
        const min = Number(element.min || 0);
        const max = Number(element.max || 100);
        const step = Number(element.step || 1) || 1;
        const sign = direction === "LEFT" || direction === "DOWN" ? -1 : 1;
        const next = Math.max(min, Math.min(max, Number(element.value || min) + step * sign));

        if (next !== Number(element.value)) {
            element.value = String(next);
            element.dispatchEvent(new Event("input", { bubbles: true }));
            element.dispatchEvent(new Event("change", { bubbles: true }));
            playSound("navigate");
        }
        return true;
    }

    if (element.tagName === "SELECT" && ["UP", "DOWN", "LEFT", "RIGHT"].includes(direction)) {
        const sign = direction === "LEFT" || direction === "UP" ? -1 : 1;
        const next = Math.max(0, Math.min(element.options.length - 1, element.selectedIndex + sign));
        if (next !== element.selectedIndex) {
            element.selectedIndex = next;
            element.dispatchEvent(new Event("change", { bubbles: true }));
            playSound("navigate");
        }
        return true;
    }

    return false;
}

function bestSpatialCandidate(elements, current, direction) {
    const origin = elementCenter(current);
    let best = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const candidate of elements) {
        if (candidate === current)
            continue;

        const target = elementCenter(candidate);
        const dx = target.x - origin.x;
        const dy = target.y - origin.y;
        const valid =
            direction === "LEFT" ? dx < -6 :
            direction === "RIGHT" ? dx > 6 :
            direction === "UP" ? dy < -6 :
            dy > 6;

        if (!valid)
            continue;

        const horizontal = direction === "LEFT" || direction === "RIGHT";
        const mainDistance = horizontal ? Math.abs(dx) : Math.abs(dy);
        const crossDistance = horizontal ? Math.abs(dy) : Math.abs(dx);
        const overlap = horizontal
            ? Math.max(0, Math.min(origin.rect.bottom, target.rect.bottom) - Math.max(origin.rect.top, target.rect.top))
            : Math.max(0, Math.min(origin.rect.right, target.rect.right) - Math.max(origin.rect.left, target.rect.left));

        // Heavily prefer controls in the same row/column while still allowing
        // natural jumps across responsive grids.
        const score = mainDistance + crossDistance * 1.85 - (overlap > 0 ? 95 : 0);

        if (score < bestScore) {
            bestScore = score;
            best = candidate;
        }
    }

    return best;
}

function moveSpatialFocus(direction, options = {}) {
    if (inputMode !== "controller" && !options.keepMode)
        setInputMode("keyboard");

    if (!options.ignoreControlValue && changeNativeControl(direction))
        return;

    const elements = focusables();
    if (!elements.length)
        return;

    if (!focusedElement || !elements.includes(focusedElement)) {
        setFocused(elements[0]);
        return;
    }

    const current = focusedElement;
    let best = bestSpatialCandidate(elements, current, direction);

    if (best && best !== current) {
        playSound("navigate");
        setFocused(best);
        return;
    }

    // Reaching an edge is also a scroll request. This fixes long pages where
    // the old controller system could never reach controls below the viewport.
    const vertical = direction === "UP" || direction === "DOWN";
    if (vertical && !options.afterScroll) {
        const moved = scrollFocusedRegion(direction === "UP" ? -1 : 1, 0.52);
        if (moved) {
            clearTimeout(pendingFocusRetry);
            pendingFocusRetry = setTimeout(() => {
                moveSpatialFocus(direction, { keepMode: true, ignoreControlValue: true, afterScroll: true });
            }, App.settings?.reducedMotion ? 10 : 110);
            return;
        }
    }

    // Last-resort linear movement keeps unusual custom controls reachable.
    const index = elements.indexOf(current);
    const delta = direction === "LEFT" || direction === "UP" ? -1 : 1;
    const fallback = elements[Math.max(0, Math.min(elements.length - 1, index + delta))];

    if (fallback && fallback !== current) {
        playSound("navigate");
        setFocused(fallback);
    }
}

function refreshSpatialFocus(force = false) {
    const elements = focusables();

    if (!elements.length) {
        focusedElement = null;
        return;
    }

    if (inputMode === "pointer") {
        document.querySelectorAll(".focused")
            .forEach(element => element.classList.remove("focused"));
        return;
    }

    if (force || !focusedElement || !elements.includes(focusedElement))
        setFocused(elements[0], { noScroll: true });
}

function activeScrollableSurface() {
    const root = activeFocusRoot();
    const candidates = [
        ...scrollableAncestors(focusedElement),
        ...(root ? Array.from(root.querySelectorAll(
            ".xbox-profile-scroll, .v7-guide-body, .library-content, .v7-library-main, .settings-content, .page, .panel"
        )) : [])
    ];

    return candidates.find(element => isElementVisible(element) && isScrollable(element)) || null;
}

function scrollFocusedRegion(direction, factor = 0.62) {
    const target = nearestScrollable(focusedElement) || activeScrollableSurface();
    const surface = target && isScrollable(target) ? target : activeScrollableSurface();

    if (!surface)
        return false;

    const amount = Math.max(180, surface.clientHeight * factor) * direction;
    const before = surface.scrollTop;
    const canMove = direction < 0
        ? before > 0
        : before < surface.scrollHeight - surface.clientHeight - 1;

    if (!canMove)
        return false;

    surface.scrollBy({ top: amount, behavior: scrollBehavior() });
    return true;
}

function activateFocused() {
    if (!focusedElement || !document.body.contains(focusedElement))
        refreshSpatialFocus(true);

    const element = focusedElement;
    if (!element)
        return;

    if (element.tagName === "INPUT" && ["text", "search", "number", "color"].includes(element.type)) {
        element.focus();
        return;
    }

    playSound("select");
    element.click?.();
}

function isTypingTarget(element) {
    return element && ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName) && element.type !== "range";
}

function closeKeyboardLayer() {
    if (typeof closeTopLayer === "function" && closeTopLayer())
        return true;
    return false;
}

document.addEventListener("keydown", event => {
    if (isTypingTarget(document.activeElement)) {
        if (event.key === "Escape") {
            document.activeElement.blur();
            setInputMode("keyboard");
            event.preventDefault();
        }
        return;
    }

    switch (event.key) {
        case "ArrowUp": setInputMode("keyboard"); moveSpatialFocus("UP"); event.preventDefault(); break;
        case "ArrowDown": setInputMode("keyboard"); moveSpatialFocus("DOWN"); event.preventDefault(); break;
        case "ArrowLeft": setInputMode("keyboard"); moveSpatialFocus("LEFT"); event.preventDefault(); break;
        case "ArrowRight": setInputMode("keyboard"); moveSpatialFocus("RIGHT"); event.preventDefault(); break;
        case "Enter":
        case " ":
            setInputMode("keyboard");
            activateFocused();
            event.preventDefault();
            break;
        case "PageUp": scrollFocusedRegion(-1, .8); event.preventDefault(); break;
        case "PageDown": scrollFocusedRegion(1, .8); event.preventDefault(); break;
        case "Escape":
            if (!closeKeyboardLayer() && App.currentPage !== "home")
                App.page("home");
            event.preventDefault();
            break;
        case "F2": toggleGuide(); event.preventDefault(); break;
        case "F11": App.send({ type: "toggleFullscreen" }); event.preventDefault(); break;
        case "e":
        case "E": editFocusedGame(); break;
    }

    if (event.ctrlKey && event.key.toLowerCase() === "f") {
        App.page("library");
        setTimeout(() => document.getElementById("library-search")?.focus(), 60);
        event.preventDefault();
    }
});

document.addEventListener("pointermove", event => {
    if (lastPointerX === null || lastPointerY === null) {
        lastPointerX = event.clientX;
        lastPointerY = event.clientY;
        return;
    }

    const distance = Math.abs(event.clientX - lastPointerX) + Math.abs(event.clientY - lastPointerY);
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;

    if (distance >= 3)
        setInputMode("pointer");
}, { passive: true });

document.addEventListener("pointerdown", event => {
    setInputMode("pointer");
    const target = event.target.closest?.(INTERACTIVE_SELECTOR);
    if (target)
        focusedElement = target;
});

document.addEventListener("pointerover", event => {
    if (inputMode !== "pointer" || App.currentPage !== "home")
        return;
    const game = event.target.closest?.("[data-game-id]");
    const id = Number(game?.dataset.gameId || 0);
    if (id > 0)
        App.focusGame(id);
});

document.addEventListener("pointerout", event => {
    if (inputMode !== "pointer" || App.currentPage !== "home")
        return;
    const fromGame = event.target.closest?.("[data-game-id]");
    const toGame = event.relatedTarget?.closest?.("[data-game-id]");
    if (fromGame && !toGame)
        App.clearGameFocus();
});

document.addEventListener("app:page", () => {
    focusedElement = null;
    setTimeout(() => refreshSpatialFocus(true), 45);
});

window.setInputMode = setInputMode;
window.setFocused = setFocused;
window.moveSpatialFocus = moveSpatialFocus;
window.refreshSpatialFocus = refreshSpatialFocus;
window.activateFocused = activateFocused;
window.scrollFocusedRegion = scrollFocusedRegion;
window.focusables = focusables;
