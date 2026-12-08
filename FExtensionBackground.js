"use strict";
// Do not import or export anything in this file. It is used as a background script for the Chrome extension.
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};

var FExtensionBackground = /** @class */ (function () {
    function FExtensionBackground() {
        console.log('Extension background started.');
        chrome.runtime.onMessageExternal.addListener(FExtensionBackground.Listener);
        // this.listenToExtensionUpdate()
        // this.listenToExtensionUninstall()
    }
    FExtensionBackground.storageDestroy = function (key) {
        if (typeof key != 'string')
            throw new Error('key is not string.');
        return new Promise(function (resolve) {
            chrome.storage.local.remove(key, function () {
                resolve();
            });
        });
    };
    // private listenToExtensionUpdate() {
    //     chrome.runtime.onInstalled.addListener(async (details: any) => {
    //         if (details.reason == chrome.runtime.OnInstalledReason.UPDATE) {
    //             console.log('Game updated. Show new update info page.')
    //             await chrome.tabs.create({
    //                 url: 'https://icedodo.io/drafted_labs/?utm_source=on_extension_updated',
    //                 active: true
    //             })
    //         }
    //     })
    // }
    // private listenToExtensionUninstall() {
    //     console.log('Exit survey and message.')
    //     chrome.runtime.setUninstallURL('https://onionfist.com/partner/uninstalled/')
    // }
    FExtensionBackground.Listener = function (request, sender, sendResponse) {
        return __awaiter(this, void 0, void 0, function () {
            var responseBody, error_1, errMsg;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        _a.trys.push([0, 2, , 3]);
                        if (request.code == null)
                            throw new Error('request.code is null');
                        return [4 /*yield*/, FExtensionBackground.onMessageReceived(request.code, request.payload)];
                    case 1:
                        responseBody = _a.sent();
                        sendResponse(JSON.stringify({ responseBody: responseBody, errMsg: null }));
                        return [3 /*break*/, 3];
                    case 2:
                        error_1 = _a.sent();
                        errMsg = error_1 instanceof Error ? error_1.message : 'Unknown err';
                        console.error('FExtensionBackground Error: ' + errMsg);
                        sendResponse(JSON.stringify({ errMsg: errMsg }));
                        return [3 /*break*/, 3];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    FExtensionBackground.onMessageReceived = function (code, payloadStringified) {
        var payload = JSON.parse(payloadStringified);
        switch (code) {
            case 'storageGet': return FExtensionBackground.storageGet(payload.key);
            case 'storageSet': return FExtensionBackground.storageSet(payload.key, payload.value);
            case 'storageDestroy': return FExtensionBackground.storageDestroy(payload.key);
            default: throw new Error('Unknown code: ' + code);
        }
    };
    FExtensionBackground.storageSet = function (key, value) {
        if (typeof key != 'string')
            throw new Error('key is not string.');
        if ((typeof value != 'string') && (typeof value === 'number'))
            throw new Error('value is not string or number.');
        return new Promise(function (resolve) {
            var _a;
            var saveObject = (_a = {}, _a[key] = value, _a);
            chrome.storage.local.set(saveObject, function () {
                resolve();
            });
        });
    };
    FExtensionBackground.storageGet = function (key) {
        if (typeof key != 'string')
            throw new Error('key is not string.');
        return new Promise(function (resolve) {
            chrome.storage.local.get(key, function (result) {
                var _a;
                resolve((_a = result[key]) !== null && _a !== void 0 ? _a : null);
            });
        });
    };
    return FExtensionBackground;
}());
new FExtensionBackground();

// ---- Mod menu window -------------------------------------------------------
// Opens (or focuses) the standalone mod menu window. Triggered by the game page
// (Insert key) or the extension shortcut declared in manifest.json.
(function () {
    var WIN_KEY = 'iceDodoMod.menuWindowId';
    function openMenu() {
        return chrome.storage.session.get(WIN_KEY).then(function (r) {
            var id = r[WIN_KEY];
            if (id == null) return null;
            return chrome.windows.update(id, { focused: true, state: 'normal' }).catch(function () { return null; });
        }).then(function (existing) {
            if (existing) return;
            return chrome.windows.create({
                url: chrome.runtime.getURL('mod/menu.html'),
                type: 'popup', width: 880, height: 600, focused: true
            }).then(function (w) {
                var o = {}; o[WIN_KEY] = w.id;
                return chrome.storage.session.set(o);
            });
        }).catch(function (e) { console.warn('openMenu failed', e); });
    }
    chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
        if (msg && msg.type === 'iceDodoMod.openMenu') { openMenu(); sendResponse({ ok: true }); }
    });
    if (chrome.commands && chrome.commands.onCommand) {
        chrome.commands.onCommand.addListener(function (cmd) { if (cmd === 'open-mod-menu') openMenu(); });
    }
    chrome.windows.onRemoved.addListener(function (id) {
        chrome.storage.session.get(WIN_KEY).then(function (r) {
            if (r[WIN_KEY] === id) chrome.storage.session.remove(WIN_KEY);
        });
    });
})();
