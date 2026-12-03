import { PlaceholderProvider, init as initPlaceholderProvider } from "./PlaceholderProvider.js";
import { init as initPlaceholderScheduler } from "./PlaceholderScheduler.js";

export { PlaceholderProvider, initPlaceholderProvider, initPlaceholderScheduler };

export function init() {
    initPlaceholderProvider();
    initPlaceholderScheduler();
}
