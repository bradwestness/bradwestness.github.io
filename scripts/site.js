(function () {
    "use strict";

    var darkMode = window.matchMedia("(prefers-color-scheme: dark)");

    // Theme switcher --------------------------------------------------------

    var THEME_KEY = "theme";
    var root = document.documentElement;
    var themeToggle = document.getElementById("theme-toggle");
    var prismLight = document.getElementById("prism-light");
    var prismDark = document.getElementById("prism-dark");

    var getSystemTheme = function () {
        return darkMode.matches ? "dark" : "light";
    };

    var getSavedTheme = function () {
        try {
            var saved = localStorage.getItem(THEME_KEY);
            return saved === "light" || saved === "dark" ? saved : null;
        } catch (e) {
            return null;
        }
    };

    var setSavedTheme = function (value) {
        try {
            if (value) {
                localStorage.setItem(THEME_KEY, value);
            } else {
                localStorage.removeItem(THEME_KEY);
            }
        } catch (e) {}
    };

    var getEffectiveTheme = function () {
        return root.getAttribute("data-theme") || getSystemTheme();
    };

    var syncThemeUI = function () {
        var override = root.getAttribute("data-theme");
        var effective = override || getSystemTheme();

        if (prismLight && prismDark) {
            if (override === "light") {
                prismLight.media = "all";
                prismDark.media = "not all";
            } else if (override === "dark") {
                prismLight.media = "not all";
                prismDark.media = "all";
            } else {
                prismLight.media = "(prefers-color-scheme: light)";
                prismDark.media = "(prefers-color-scheme: dark)";
            }
        }

        if (themeToggle) {
            var next = effective === "dark" ? "light" : "dark";
            var label = "Switch to " + next + " mode";
            if (override && next === getSystemTheme()) {
                label += " (follow system)";
            }
            themeToggle.setAttribute("aria-label", label);
            themeToggle.setAttribute("title", label);
            themeToggle.setAttribute("aria-pressed", String(Boolean(override)));
        }
    };

    if (themeToggle) {
        themeToggle.addEventListener("click", function () {
            var target = getEffectiveTheme() === "dark" ? "light" : "dark";
            if (target === getSystemTheme()) {
                root.removeAttribute("data-theme");
                setSavedTheme(null);
            } else {
                root.setAttribute("data-theme", target);
                setSavedTheme(target);
            }
            syncThemeUI();
        });
    }

    var onSystemThemeChange = function () {
        if (!getSavedTheme()) {
            root.removeAttribute("data-theme");
        }
        syncThemeUI();
    };

    if (darkMode.addEventListener) {
        darkMode.addEventListener("change", onSystemThemeChange);
    } else if (darkMode.addListener) {
        darkMode.addListener(onSystemThemeChange);
    }

    syncThemeUI();

    // Cookie notice ---------------------------------------------------------

    var cookieName = "acceptCookies";

    var hasCookie = function (key) {
        return document.cookie.split(";").some(function (c) {
            return c.trim().indexOf(key + "=") === 0;
        });
    };

    var setCookie = function (key, value, expiryDays) {
        var expires = new Date(Date.now() + expiryDays * 864e5).toUTCString();
        document.cookie = key + "=" + encodeURIComponent(value) + ";expires=" + expires + ";path=/;SameSite=Lax";
    };

    var cookieAlert = document.getElementById("cookie-alert");
    var acceptCookies = document.getElementById("accept-cookies");

    if (cookieAlert && !hasCookie(cookieName)) {
        cookieAlert.hidden = false;
    }

    if (acceptCookies) {
        acceptCookies.addEventListener("click", function () {
            setCookie(cookieName, true, 365);
            cookieAlert.hidden = true;
        });
    }

    // Post content enhancements --------------------------------------------

    // Wrap tables so wide ones scroll horizontally instead of breaking layout.
    document.querySelectorAll(".post-content table").forEach(function (table) {
        if (table.parentElement.classList.contains("table-wrapper")) {
            return;
        }
        var wrapper = document.createElement("div");
        wrapper.className = "table-wrapper";
        table.parentNode.insertBefore(wrapper, table);
        wrapper.appendChild(table);
    });

    // Diagrams --------------------------------------------------------------

    if (window.mermaid) {
        window.mermaid.initialize({
            startOnLoad: true,
            theme: getEffectiveTheme() === "dark" ? "dark" : "neutral"
        });
    }
})();
