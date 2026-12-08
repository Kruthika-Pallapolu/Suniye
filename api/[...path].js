// Mark the shared backend as serverless before it configures multipart limits.
process.env.SUNIYE_SERVERLESS = '1';

// One same-origin Vercel Function serves the Express API and realtime upgrade.
// The HTTP server is exported without calling listen(); Vercel owns the port.
const backend = await import('../server/index.js');
export default backend.default;
