// Production configuration (npm run build, used by Netlify).
//
// After the backend is deployed on Render, replace the URL below with your
// Render service URL, e.g. 'https://orderflow-api.onrender.com/api'.
// (You can also override it at build time via the API_BASE_URL env var on Netlify.)
export const environment = {
  production: true,
  apiBaseUrl: 'https://orderflow-api-nehk.onrender.com/api',
};
