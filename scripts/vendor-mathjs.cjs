#!/usr/bin/env node
"use strict";

// Re-vendors Math.js's prebuilt browser bundle (node_modules/mathjs/lib/browser/math.js)
// into src/math/modules/math.min.js, whenever the `mathjs` devDependency is bumped.
// Same approach as TW-Hover-Tilt's scripts/vendor-hover-tilt.cjs, simpler here: the
// bundle is already minified and is a UMD wrapper, which TiddlyWiki's module sandbox
// (`function(module, exports, require)`) runs as-is through its CommonJS branch.
// So the script only prepends the TW header, keeps Math.js's own banner (version, date,
// Apache-2.0 licence) untouched (inlining it from math.js.LICENSE.txt when the bundle
// only references it, as since 15.3.0), and drops the trailing sourceMappingURL comment (the
// .map file is not shipped). It then rewrites the "Math.js vX.Y.Z (month year)" line of
// both licence.tid files so they always match the vendored version.

const fs = require("fs");
const path = require("path");

const packageRoot = path.dirname(require.resolve("mathjs/package.json"));
const SOURCE = path.join(packageRoot, "lib", "browser", "math.js");
const ROOT = path.join(__dirname, "..");
const TARGET = path.join(ROOT, "src", "math", "modules", "math.min.js");
const LICENCES = [
  {
    file: path.join(ROOT, "src", "math", "language", "en-GB", "licence.tid"),
    months: ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"],
  },
  {
    file: path.join(ROOT, "src", "math", "language", "fr-FR", "licence.tid"),
    months: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
  },
];

const HEADER = [
  "/*\\",
  "title: $:/plugins/nikorion/math/modules/math.min.js",
  "type: application/javascript",
  "module-type: library",
  "\\*/",
  "",
  "",
].join("\n");

function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(packageRoot, "package.json"), "utf8"));
  let source = fs.readFileSync(SOURCE, "utf8").replace(/\r\n/g, "\n");

  // Since 15.3.0 the licence banners (Math.js, plus bundled libraries such as decimal.js)
  // live in a separate math.js.LICENSE.txt, referenced by a one-line comment at the top
  // of the bundle. That file is not shipped with the plugin, so inline it in place of
  // the reference: the licences must travel with the code.
  const licenceRef = /^\/\*! For license information please see (\S+) \*\/\n/;
  const ref = source.match(licenceRef);
  if (ref) {
    const licenceText = fs.readFileSync(path.join(path.dirname(SOURCE), ref[1]), "utf8").replace(/\r\n/g, "\n");
    source = licenceText.trimEnd() + "\n\n" + source.replace(licenceRef, "");
  }

  // Math.js's banner carries the release date; fail loudly if its shape changed.
  const banner = source.match(/@version\s+(\S+)\s*\n\s*\*\s*@date\s+(\d{4})-(\d{2})-\d{2}/);
  if (!banner || banner[1] !== pkg.version) {
    throw new Error(
      "vendor-mathjs: expected a '@version " + pkg.version + "' / '@date YYYY-MM-DD' banner in " +
      SOURCE + " — Math.js's build output shape may have changed, check by hand before re-vendoring."
    );
  }
  if (!/^!function\(e,t\)\{"object"==typeof exports&&"object"==typeof module/m.test(source)) {
    throw new Error(
      "vendor-mathjs: expected a UMD wrapper in " + SOURCE +
      " — TiddlyWiki needs its CommonJS branch, check by hand before re-vendoring."
    );
  }

  source = source.replace(/\n\/\/# sourceMappingURL=.*\s*$/, "\n");
  fs.writeFileSync(TARGET, HEADER + source, "utf8");
  console.log("[vendor-mathjs] wrote " + path.relative(process.cwd(), TARGET) + " (Math.js " + pkg.version + ")");

  const year = banner[2];
  const monthIndex = Number(banner[3]) - 1;
  for (const { file, months } of LICENCES) {
    const text = fs.readFileSync(file, "utf8");
    const updated = text.replace(
      /Math\.js v\d+\.\d+\.\d+ \([^)]*\)/,
      "Math.js v" + pkg.version + " (" + months[monthIndex] + " " + year + ")"
    );
    if (updated === text && !text.includes("Math.js v" + pkg.version + " (")) {
      throw new Error("vendor-mathjs: no 'Math.js vX.Y.Z (…)' line found in " + file);
    }
    fs.writeFileSync(file, updated, "utf8");
    console.log("[vendor-mathjs] updated " + path.relative(process.cwd(), file));
  }
}

try {
  main();
} catch (err) {
  console.error(err);
  process.exit(1);
}
