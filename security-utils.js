(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.FaradaySecurity = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
    'use strict';

    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"']/g, character => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[character]);
    }

    function safeImageUrl(value) {
        const input = String(value ?? '').trim();
        if (!input || /[\u0000-\u001f\u007f\\]/.test(input)) return '';

        if (/^data:/i.test(input)) {
            const match = input.match(/^data:image\/(png|jpeg|gif|webp);base64,([a-z0-9+/]+={0,2})$/i);
            if (!match || match[2].length % 4 !== 0) return '';
            return input;
        }

        if (/^https:\/\//i.test(input)) {
            try {
                const parsed = new URL(input);
                if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) return '';
                return input;
            } catch {
                return '';
            }
        }

        // Relative paths and same-site root paths only. Scheme-like and
        // protocol-relative values are rejected before resolving against base.
        if (input.startsWith('//') || input.includes(':')) return '';
        try {
            const parsed = new URL(input, 'https://faraday.invalid/');
            return parsed.origin === 'https://faraday.invalid' ? input : '';
        } catch {
            return '';
        }
    }

    function jsStringArgument(value) {
        return escapeHtml(JSON.stringify(String(value ?? '')));
    }

    return Object.freeze({ escapeHtml, safeImageUrl, jsStringArgument });
});
