(function () {
    "use strict";

    var darkMode = window.matchMedia("(prefers-color-scheme: dark)");

    // Theme switcher --------------------------------------------------------

    var THEME_KEY = "theme";
    var root = document.documentElement;
    var themeToggle = document.getElementById("theme-toggle");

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

    // Reading progress bar on post pages -----------------------------------

    var header = document.querySelector("body > header.site-header");
    var postContent = document.querySelector("article.post .post-content");

    if (header && postContent) {
        var progressTrack = document.createElement("div");
        progressTrack.className = "reading-progress";
        progressTrack.setAttribute("aria-hidden", "true");

        var progressBar = document.createElement("div");
        progressBar.className = "reading-progress-bar";
        progressTrack.appendChild(progressBar);

        header.classList.add("has-reading-progress");
        header.appendChild(progressTrack);

        var progressTicking = false;
        var updateReadingProgress = function () {
            progressTicking = false;
            var endY = postContent.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
            var ratio = endY <= 0 ? 1 : Math.min(1, Math.max(0, window.scrollY / endY));
            progressBar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
        };

        var scheduleReadingProgress = function () {
            if (!progressTicking) {
                progressTicking = true;
                window.requestAnimationFrame(updateReadingProgress);
            }
        };

        window.addEventListener("scroll", scheduleReadingProgress, { passive: true });
        window.addEventListener("resize", scheduleReadingProgress, { passive: true });
        window.addEventListener("load", scheduleReadingProgress);
        updateReadingProgress();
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

    // Add a lightweight copy button to fenced code blocks.
    if (navigator.clipboard && navigator.clipboard.writeText) {
        document.querySelectorAll(".post-content pre").forEach(function (pre) {
            var code = pre.querySelector("code");
            if (!code) {
                return;
            }
            var block = pre.parentElement;
            if (!block.classList.contains("code-block")) {
                block = document.createElement("div");
                block.className = "code-block";
                pre.parentNode.insertBefore(block, pre);
                block.appendChild(pre);
            }
            var button = document.createElement("button");
            button.type = "button";
            button.className = "code-copy";
            button.textContent = "Copy";
            button.setAttribute("aria-label", "Copy code to clipboard");
            button.addEventListener("click", function () {
                navigator.clipboard.writeText(code.textContent).then(function () {
                    button.textContent = "Copied";
                    window.setTimeout(function () {
                        button.textContent = "Copy";
                    }, 1800);
                });
            });
            block.appendChild(button);
        });
    }
})();
