// SPDX-License-Identifier: AGPL-3.0-or-later
// Dr. Beat. Copyright (C) 2026 Carol and Josh (jhdrummer3).
// Loads the game's files together, the way the apps do.   const { DB, DBS } = require("./load")(withSamples)
"use strict";
const fs = require("fs"), path = require("path"), W = path.join(__dirname, "..", "www");
module.exports = samples => {
  const names = samples ? fs.readdirSync(path.join(W, "samples")).filter(f => f.endsWith(".js")).map(f => "samples/" + f) : [];
  const files = names.concat(["songs.js", "sounds.js", "courses.js", "life.js", "season.js", "data.js", "game.js", "draw.js"].filter(f => fs.existsSync(path.join(W, f))));
  const has = n => "typeof " + n + " === 'undefined' ? null : " + n;
  return new Function("module", files.map(f => fs.readFileSync(path.join(W, f), "utf8")).join("\n;\n") + "\n;return { " + ["DBM", "DBS", "DBC", "DBL", "DBW", "DBD", "DB", "DBDR"].map(n => n + ": " + has(n)).join(", ") + " };")(undefined);
};
