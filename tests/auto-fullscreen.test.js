const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../src/tweaks/player.js'), 'utf8');

function setup({ enabled = true, hasPlayer = true, paused = false, reject = false, hidden = false } = {}) {
    const listeners = new Map();
    const location = { pathname: '/watch', search: '?v=first' };
    const video = { paused };
    let calls = 0;
    const player = {
        querySelector: () => video,
        contains: target => target === video,
        classList: { contains: () => false },
        async requestFullscreen() {
            calls++;
            if (reject) throw Error('User activation required');
            document.fullscreenElement = player;
            await emit('fullscreenchange');
        }
    };
    const document = {
        hidden,
        fullscreenElement: null,
        getElementById: () => hasPlayer ? player : null,
        addEventListener(type, listener) {
            if (!listeners.has(type)) listeners.set(type, new Set());
            listeners.get(type).add(listener);
        },
        removeEventListener(type, listener) {
            listeners.get(type)?.delete(listener);
        }
    };
    async function emit(type, extra = {}) {
        await Promise.all([...listeners.get(type) || []].map(listener => listener({ type, target: video, ...extra })));
    }
    const window = {};
    window.top = window;
    const ytTweaks = { tweaks: [] };
    vm.runInNewContext(source, { ytTweaks, document, window, location, URLSearchParams });
    const init = settings => ytTweaks.tweaks[0](settings);
    init({ autoFullscreen: enabled });
    return {
        document, player, video, location, ytTweaks, init, emit, listeners,
        get calls() { return calls; },
        allow() { reject = false; },
        showPlayer() { hasPlayer = true; }
    };
}

const flush = () => new Promise(resolve => setImmediate(resolve));

test('disabled by default and does not register listeners', async () => {
    const s = setup({ enabled: false });
    await s.emit('playing');
    assert.equal(s.calls, 0);
    assert.equal(s.ytTweaks.autoFullscreen, undefined);
});

test('enters fullscreen once and respects manual exit', async () => {
    const s = setup();
    await flush();
    assert.equal(s.calls, 1);
    s.document.fullscreenElement = null;
    await s.emit('fullscreenchange');
    await s.emit('playing');
    assert.equal(s.calls, 1);
    assert.equal(s.ytTweaks.autoFullscreen.entered, true);
});

test('a new watch video can enter fullscreen', async () => {
    const s = setup();
    await flush();
    s.document.fullscreenElement = null;
    s.location.search = '?v=second';
    await s.emit('yt-navigate-finish');
    assert.equal(s.calls, 2);
});

test('denied requests retry on real player interactions, not unrelated clicks', async () => {
    const s = setup({ reject: true });
    await flush();
    assert.equal(s.ytTweaks.autoFullscreen.entered, false);
    s.allow();
    await s.emit('click', { isTrusted: false });
    await s.emit('click', { isTrusted: true, target: {} });
    assert.equal(s.calls, 1);
    await s.emit('click', { isTrusted: true });
    assert.equal(s.calls, 2);
    assert.equal(s.ytTweaks.autoFullscreen.entered, true);
});

test('missing player is safe and playback can retry later', async () => {
    const s = setup({ hasPlayer: false });
    assert.equal(s.calls, 0);
    s.showPlayer();
    await s.emit('playing');
    assert.equal(s.calls, 1);
});

test('does not enter fullscreen on unrelated pages or for unrelated videos', async () => {
    const s = setup({ paused: true });
    s.video.paused = false;
    await s.emit('playing', { target: {} });
    assert.equal(s.calls, 0);
    s.location.pathname = '/shorts/abc';
    await s.emit('playing');
    assert.equal(s.calls, 0);
});

test('storage reload preserves manual exit and removing the setting cleans listeners', async () => {
    const s = setup();
    await flush();
    s.document.fullscreenElement = null;
    s.ytTweaks.autoFullscreen.storageChanged();
    s.init({ autoFullscreen: true });
    await s.emit('playing');
    assert.equal(s.calls, 1);
    s.ytTweaks.autoFullscreen.storageChanged();
    s.init({ autoFullscreen: false });
    assert.equal([...s.listeners.values()].reduce((sum, list) => sum + list.size, 0), 0);
    await s.emit('playing');
    assert.equal(s.calls, 1);
});

test('does not fullscreen a background tab', async () => {
    const s = setup({ hidden: true });
    await s.emit('playing');
    assert.equal(s.calls, 0);
});
