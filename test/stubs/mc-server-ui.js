/**
 * Realistic stub for @minecraft/server-ui used by node --test.
 */

let nextResponse = { canceled: true, selection: 0, formValues: [] };
let responseQueue = [];
let shownForms = [];

export function setNextFormResponse(res) {
    nextResponse = res;
}

export function setFormResponseQueue(responses) {
    responseQueue = [...responses];
}

export function getShownForms() {
    return shownForms;
}

export function clearShownForms() {
    shownForms = [];
}

function popResponse() {
    if (responseQueue.length > 0) {
        return responseQueue.shift();
    }
    return nextResponse;
}

export class ActionFormData {
    constructor() {
        this._title = "";
        this._body = "";
        this._buttons = [];
    }
    title(t) { this._title = t; return this; }
    body(b) { this._body = b; return this; }
    header(t) { this._buttons.push({ type: "header", text: t }); return this; }
    label(t) { this._buttons.push({ type: "label", text: t }); return this; }
    divider() { this._buttons.push({ type: "divider" }); return this; }
    button(text, iconPath) { this._buttons.push({ text, iconPath }); return this; }
    async show(_player) {
        shownForms.push(this);
        return popResponse();
    }
}

export class ModalFormData {
    constructor() {
        this._title = "";
        this._fields = [];
    }
    title(t) { this._title = t; return this; }
    header(t) { this._fields.push({ type: "header", text: t }); return this; }
    label(t) { this._fields.push({ type: "label", text: t }); return this; }
    divider() { this._fields.push({ type: "divider" }); return this; }
    submitButton(t) { this._submitButton = t; return this; }
    textField(label, placeholder, options) {
        this._fields.push({ type: "textField", label, placeholder, options });
        return this;
    }
    dropdown(label, options, dropdownOptions) {
        this._fields.push({ type: "dropdown", label, options, dropdownOptions });
        return this;
    }
    slider(label, min, max, sliderOptions) {
        this._fields.push({ type: "slider", label, min, max, sliderOptions });
        return this;
    }
    toggle(label, toggleOptions) {
        this._fields.push({ type: "toggle", label, toggleOptions });
        return this;
    }
    async show(_player) {
        shownForms.push(this);
        return popResponse();
    }
}

export class MessageFormData {
    constructor() {
        this._title = "";
        this._body = "";
        this._button1 = "";
        this._button2 = "";
    }
    title(t) { this._title = t; return this; }
    body(b) { this._body = b; return this; }
    button1(t) { this._button1 = t; return this; }
    button2(t) { this._button2 = t; return this; }
    async show(_player) {
        shownForms.push(this);
        return popResponse();
    }
}
