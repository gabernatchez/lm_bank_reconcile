// Service worker: schedules nightly sync of LM accounts.
// Sync logic lives in the options/popup pages; here we just open them as needed
// or use chrome.alarms to trigger a fetch when the browser is open.
const ALARM = 'lm-nightly-sync';
chrome.runtime.onInstalled.addListener(() => {
    chrome.alarms.create(ALARM, {
        when: Date.now() + 60_000,
        periodInMinutes: 60 * 6, // every 6 hours when browser is open
    });
});
chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name !== ALARM)
        return;
    try {
        const { lmToken } = await chrome.storage.local.get('lmToken');
        if (!lmToken)
            return;
        // Background can't import app modules cleanly without bundling; do a minimal fetch and stash a timestamp.
        // The options UI does the full sync. Here we just record "last seen alive".
        const ping = await fetch('https://dev.lunchmoney.app/v1/me', {
            headers: { Authorization: `Bearer ${lmToken}` },
        });
        await chrome.storage.local.set({
            lastBackgroundCheck: new Date().toISOString(),
            lastBackgroundOk: ping.ok,
        });
    }
    catch (e) {
        await chrome.storage.local.set({
            lastBackgroundCheck: new Date().toISOString(),
            lastBackgroundOk: false,
            lastBackgroundError: String(e),
        });
    }
});
export {};
