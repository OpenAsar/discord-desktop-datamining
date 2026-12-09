"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
class Backoff {
    min;
    max;
    jitter;
    _current;
    _timeoutId;
    _callback;
    _fails = 0;
    constructor(min = 500, max = null, jitter = true) {
        if (min <= 0) {
            throw Error(`Backoff min value must be greater than zero or backoff will never back-off.`);
        }
        this.min = min;
        this.max = max != null ? max : min * 10;
        this.jitter = jitter;
        this._current = min;
    }
    get fails() {
        return this._fails;
    }
    get current() {
        return this._current;
    }
    get pending() {
        return this._timeoutId != null;
    }
    succeed() {
        this.cancel();
        this._fails = 0;
        this._current = this.min;
    }
    fail(callback, minDelayMs) {
        this._fails += 1;
        let delay = this._current * 2;
        if (this.jitter) {
            delay *= Math.random();
        }
        this._current = Math.min(this._current + delay, this.max);
        const scheduledDelay = minDelayMs != null && minDelayMs > this._current ? minDelayMs : this._current;
        if (callback != null) {
            if (this._timeoutId != null) {
                if (this._callback !== callback) {
                    throw new Error('callback already pending');
                }
                else {
                    this.cancel();
                }
            }
            this._callback = callback;
            this._timeoutId = setTimeout(() => {
                try {
                    if (callback != null) {
                        callback();
                    }
                }
                finally {
                    this.cancel();
                }
            }, scheduledDelay);
        }
        return scheduledDelay;
    }
    failAsync(minDelayMs) {
        return new Promise((resolve) => {
            this.fail(() => resolve(), minDelayMs);
        });
    }
    cancel() {
        this._callback = null;
        if (this._timeoutId != null) {
            clearTimeout(this._timeoutId);
            this._timeoutId = null;
        }
    }
}
exports.default = Backoff;
