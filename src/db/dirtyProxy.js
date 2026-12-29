// src/db/dirtyProxy.js - WeakMap Önbellekli Derin Dirty Tracking Proxy Motoru
const ARRAY_MUTATORS = new Set(['push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse', 'fill', 'copyWithin']);
const RAW_TARGET = Symbol('rawTarget');

function unwrapProxy(val) {
    while (val && typeof val === 'object' && val[RAW_TARGET]) {
        val = val[RAW_TARGET];
    }
    return val;
}

function createDirtyStore() {
    const dirtyUsers = new Set();
    const dirtyVersions = new Map();
    const usernameLowerMap = new Map();
    const proxyCache = new WeakMap();

    function bumpDirty(uKey) {
        if (!uKey || typeof uKey !== 'string') return;
        dirtyUsers.add(uKey);
        dirtyVersions.set(uKey, (dirtyVersions.get(uKey) || 0) + 1);
    }

    function createDeepDirtyProxy(targetObj, rootUsername) {
        targetObj = unwrapProxy(targetObj);
        if (!targetObj || typeof targetObj !== 'object' || targetObj instanceof Date || targetObj instanceof RegExp || Buffer.isBuffer(targetObj)) {
            return targetObj;
        }
        const existing = proxyCache.get(targetObj);
        if (existing) return existing;

        const proxy = new Proxy(targetObj, {
            get(target, prop) {
                if (prop === RAW_TARGET) return target;
                const val = target[prop];
                if (val && typeof val === 'object' && !(val instanceof Date) && !(val instanceof RegExp) && !Buffer.isBuffer(val)) {
                    return createDeepDirtyProxy(val, rootUsername);
                }
                if (typeof val === 'function') {
                    if (Array.isArray(target) && typeof prop === 'string' && ARRAY_MUTATORS.has(prop)) {
                        return function (...args) {
                            const cleanArgs = args.map(unwrapProxy);
                            const res = val.apply(target, cleanArgs);
                            bumpDirty(rootUsername);
                            return res;
                        };
                    }
                    return val.bind(target);
                }
                return val;
            },
            set(target, prop, value) {
                const cleanVal = unwrapProxy(value);
                if (target[prop] !== cleanVal || prop === 'length') {
                    target[prop] = cleanVal;
                    bumpDirty(rootUsername);
                }
                return true;
            },
            deleteProperty(target, prop) {
                if (prop in target) {
                    delete target[prop];
                    bumpDirty(rootUsername);
                }
                return true;
            }
        });

        proxyCache.set(targetObj, proxy);
        return proxy;
    }

    function createUsersProxy(rawObj = {}) {
        rawObj = unwrapProxy(rawObj);
        const nullProtoObj = Object.create(null);
        for (const k of Object.keys(rawObj)) {
            nullProtoObj[k] = rawObj[k];
        }
        usernameLowerMap.clear();
        for (const k of Object.keys(nullProtoObj)) {
            usernameLowerMap.set(k.toLowerCase().trim(), k);
        }
        return new Proxy(nullProtoObj, {
            get(target, prop) {
                if (prop === RAW_TARGET) return target;
                if (typeof prop === 'string' && !Object.prototype.hasOwnProperty.call(target, prop)) return undefined;
                const val = target[prop];
                if (val && typeof val === 'object' && typeof prop === 'string' && !(val instanceof Date)) {
                    return createDeepDirtyProxy(val, prop);
                }
                return val;
            },
            set(target, prop, value) {
                if (typeof prop === 'string' && ['__proto__', 'constructor', 'prototype'].includes(prop)) return true;
                target[prop] = unwrapProxy(value);
                if (typeof prop === 'string') {
                    bumpDirty(prop);
                    usernameLowerMap.set(prop.toLowerCase().trim(), prop);
                }
                return true;
            },
            deleteProperty(target, prop) {
                delete target[prop];
                if (typeof prop === 'string') {
                    dirtyUsers.delete(prop);
                    dirtyVersions.delete(prop);
                    usernameLowerMap.delete(prop.toLowerCase().trim());
                }
                return true;
            }
        });
    }

    return {
        dirtyUsers,
        dirtyVersions,
        usernameLowerMap,
        RAW_TARGET,
        bumpDirty,
        unwrapProxy,
        createUsersProxy
    };
}

module.exports = {
    createDirtyStore,
    unwrapProxy,
    RAW_TARGET
};
