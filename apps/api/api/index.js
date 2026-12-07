// The Vercel function. It loads the compiled app (`npm run build` makes dist/).
const compiled = require('../dist/vercel.js');
module.exports = compiled.default;
