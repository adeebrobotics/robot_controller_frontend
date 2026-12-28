/**
 * Resolve the application's CSS background color to an sRGB hex value that
 * Three.Color can consume. Firefox may return modern CSS color syntax (for
 * example oklch()) from getComputedStyle(), which Three.js does not parse in
 * all supported versions.
 */
export function getThemeBackgroundColor(): string {
    const probe = document.createElement('div');
    probe.className = 'bg-background';
    probe.style.cssText =
        'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;visibility:hidden;';
    document.body.appendChild(probe);

    const computedColor = getComputedStyle(probe).backgroundColor;
    document.body.removeChild(probe);

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d');

    if (context && computedColor && CSS.supports('color', computedColor)) {
        context.fillStyle = computedColor;
        context.fillRect(0, 0, 1, 1);
        const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;

        // An unsupported CSS color syntax leaves the scratch pixel transparent.
        // Keep the fallback aligned with the app palette instead of exposing a
        // browser-dependent white canvas.
        if (alpha !== 0) {
            return `#${[red, green, blue]
                .map((channel) => channel.toString(16).padStart(2, '0'))
                .join('')}`;
        }
    }

    return document.documentElement.classList.contains('dark') ? '#0b0d14' : '#f2f3f5';
}
