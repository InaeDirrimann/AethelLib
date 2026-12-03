/**
 * ESM Loader Hooks — Redirects @minecraft/* imports to local test stubs.
 */
export async function resolve(specifier, context, nextResolve) {
    if (specifier === "@minecraft/server") {
        return {
            shortCircuit: true,
            url: new URL("./stubs/mc-server.js", import.meta.url).href
        };
    }
    if (specifier === "@minecraft/server-ui") {
        return {
            shortCircuit: true,
            url: new URL("./stubs/mc-server-ui.js", import.meta.url).href
        };
    }
    return nextResolve(specifier, context);
}
