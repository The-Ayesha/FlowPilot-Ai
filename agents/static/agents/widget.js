
(function () {
    "use strict";

    // Get widget key and script URL
    const currentScript = document.currentScript;

    if (!currentScript) {
        console.error("FlowPilot: Embed script not found.");
        return;
    }

    const widgetKey = currentScript.getAttribute("data-widget-key");

    if (!widgetKey) {
        console.error("FlowPilot: data-widget-key is missing.");
        return;
    }

    const scriptUrl = new URL(currentScript.src);
    const baseUrl = scriptUrl.origin;

    // Prevent duplicate widget installation
    if (document.getElementById("flowpilot-widget-root")) {
        return;
    }

    // Root container
    const root = document.createElement("div");
    root.id = "flowpilot-widget-root";

    root.style.cssText = `
        position: fixed;
        right: 24px;
        bottom: 24px;
        z-index: 2147483647;
        font-family: Arial, sans-serif;
    `;

    // Chat window
    const chatWindow = document.createElement("div");

    chatWindow.style.cssText = `
        display: none;
        position: absolute;
        right: 0;
        bottom: 76px;
        width: 380px;
        height: 550px;
        max-height: calc(100vh - 120px);
        background: white;
        border-radius: 14px;
        overflow: hidden;
        box-shadow: 0 5px 30px rgba(0,0,0,0.20);
    `;

    // Chat iframe
    const iframe = document.createElement("iframe");

    iframe.src =
        `${baseUrl}/widget/${encodeURIComponent(widgetKey)}/`;

    iframe.title = "FlowPilot AI Chat";
    iframe.allow = "clipboard-write";

    iframe.style.cssText = `
        width: 100%;
        height: 100%;
        border: none;
        display: block;
    `;

    chatWindow.appendChild(iframe);

    // Floating launcher button
    const launcher = document.createElement("button");

    launcher.type = "button";
    launcher.innerHTML = "&#128172;";
    launcher.setAttribute("aria-label", "Open chat");

    launcher.style.cssText = `
        width: 60px;
        height: 60px;
        border: none;
        border-radius: 50%;
        background: #625bf6;
        color: white;
        font-size: 27px;
        cursor: pointer;
        box-shadow: 0 4px 15px rgba(0,0,0,0.22);
        display: flex;
        align-items: center;
        justify-content: center;
    `;

    let isOpen = false;

    launcher.addEventListener("click", function () {
        isOpen = !isOpen;

        chatWindow.style.display = isOpen ? "block" : "none";
        launcher.innerHTML = isOpen ? "&#10005;" : "&#128172;";

        launcher.setAttribute(
            "aria-label",
            isOpen ? "Close chat" : "Open chat"
        );
    });

    // Assemble widget
    root.appendChild(chatWindow);
    root.appendChild(launcher);
    document.body.appendChild(root);

    // Responsive sizing
    const responsiveStyle = document.createElement("style");

    responsiveStyle.textContent = `
        @media (max-width: 480px) {
            #flowpilot-widget-root {
                right: 12px !important;
                bottom: 12px !important;
            }

            #flowpilot-widget-root > div {
                width: calc(100vw - 24px) !important;
                height: calc(100dvh - 105px) !important;
                max-height: none !important;
                bottom: 72px !important;
            }
        }
    `;

    document.head.appendChild(responsiveStyle);

})();
