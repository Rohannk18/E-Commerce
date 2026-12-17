const {buildSync} = require("esbuild");
buildSync({
  entryPoints: ["src/server.ts"],
  platform: "node",
  target: "node22",
  bundle: true,
  packages: "external",
  alias: {"@commerceflow/shared": "../../packages/shared/src/index.ts"},
  outfile: "dist/server.js",
  footer: {js: "module.exports = module.exports.default;"},
});
