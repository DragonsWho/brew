// brew.cyoa.cafe used to serve another program, which kept its users' keys for AI services in the browser. A project opened here may
// carry somebody's script, and it could read them.
export function forgetOldBrewKeys() {
    try {
        for (const key of Object.keys(localStorage)) {
            if (key.startsWith('cyoa-llm-key-') || key === 'roboflow_api_key') localStorage.removeItem(key);
        }
    } catch { /* storage off */ }
}
