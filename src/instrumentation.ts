
export async function register() {
    if (process.env.NEXT_RUNTIME === 'nodejs') {
        const { registerOpenClawListeners } = await import('./lib/openclaw/listener');
        registerOpenClawListeners();
    }
}
