import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const staging = path.dirname(
  fileURLToPath(import.meta.url)
);

const root = fs.realpathSync(
  execFileSync(
    "git",
    ["rev-parse", "--show-toplevel"],
    { encoding: "utf8" }
  ).trim()
);

const manifest = JSON.parse(
  fs.readFileSync(
    path.join(staging, "manifest.json"),
    "utf8"
  )
);

function fail(message) {
  throw new Error(message);
}

function hash(data) {
  return crypto
    .createHash("sha256")
    .update(data)
    .digest("hex");
}

function safePath(base, relative) {
  if (
    typeof relative !== "string" ||
    path.isAbsolute(relative) ||
    relative.includes("\\") ||
    relative.split("/").some(
      part => !part ||
        part === ".." ||
        part === "." ||
        part === ".git"
    )
  ) {
    fail(`Unsafe path: ${relative}`);
  }

  const target = path.resolve(base, relative);

  if (!target.startsWith(base + path.sep)) {
    fail(`Path escapes root: ${relative}`);
  }

  let current = base;

  for (const part of relative.split("/")) {
    current = path.join(current, part);

    try {
      if (fs.lstatSync(current).isSymbolicLink()) {
        fail(`Symlink rejected: ${current}`);
      }
    } catch (error) {
      if (!["ENOENT", "ENOTDIR"].includes(error.code)) throw error;
    }
  }

  return target;
}

function readExisting(file) {
  try {
    return fs.readFileSync(file);
  } catch (error) {
    if (["ENOENT", "ENOTDIR", "EISDIR"].includes(error.code)) {
      return null;
    }
    throw error;
  }
}

function modeOf(file) {
  try {
    return fs.statSync(file).mode & 0o777;
  } catch {
    return null;
  }
}

// A directory may become a file only if the patch deletes all of it.
function checkReplaceable(directory, deletions) {
  for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
    const child = path.join(directory, item.name);
    if (item.isDirectory()) checkReplaceable(child, deletions);
    else if (!deletions.has(child)) {
      fail(`Directory not empty after patch: ${child}`);
    }
  }
}

function removeEmpty(directory) {
  for (let current = directory; current !== root;
       current = path.dirname(current)) {
    try {
      fs.rmdirSync(current);
    } catch {
      return;
    }
  }
}

function removeTree(directory) {
  for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
    if (item.isDirectory()) removeTree(path.join(directory, item.name));
  }
  fs.rmdirSync(directory);
}

const operations = [];
const seen = new Set();

try {
  const currentVersion = JSON.parse(
    fs.readFileSync(
      path.join(root, "package.json"),
      "utf8"
    )
  ).version;

  const accepted = [...manifest.baseVersions, manifest.version];

  if (!accepted.includes(currentVersion)) {
    fail(
      `Expected ${manifest.baseVersions.join(" or ")}, ` +
      `found ${currentVersion}`
    );
  }

  const mismatched = [];

  // Preflight every operation before writing.
  for (const entry of manifest.files) {
    if (seen.has(entry.path)) {
      fail(`Duplicate path: ${entry.path}`);
    }

    seen.add(entry.path);

    const destination = safePath(
      root, entry.path
    );

    const previous = readExisting(destination);

    const actualHash = previous === null
      ? null
      : hash(previous);

    // Already-applied content is accepted, so a rerun is harmless.
    if (actualHash !== entry.after &&
        !entry.before.includes(actualHash)) {
      mismatched.push(entry.path);
      continue;
    }

    let content = null;

    if (entry.operation === "write") {
      const source = safePath(
        path.join(staging, "files"),
        entry.path
      );

      content = fs.readFileSync(source);

      if (hash(content) !== entry.after) {
        fail(`Payload mismatch: ${entry.path}`);
      }
    } else if (entry.operation !== "delete") {
      fail(`Unknown operation: ${entry.operation}`);
    }

    operations.push({
      entry,
      destination,
      previous,
      previousMode: modeOf(destination),
      content
    });
  }

  if (mismatched.length) {
    fail(`Base content mismatch:\n  ${mismatched.join("\n  ")}`);
  }

  const deletions = new Set(
    operations.filter(o => o.entry.operation === "delete")
      .map(o => o.destination)
  );

  for (const { entry, destination } of operations) {
    if (entry.operation !== "write") continue;
    if (fs.existsSync(destination) &&
        fs.statSync(destination).isDirectory()) {
      checkReplaceable(destination, deletions);
    }
  }

  // Deletions run first so paths can change between file and directory.
  operations.sort((a, b) =>
    (a.entry.operation === "write") - (b.entry.operation === "write"));

  if (process.argv.includes("--dry-run")) {
    console.log(
      `PASS: ${operations.length} operations validated`
    );
    process.exit(0);
  }

  const applied = [];

  try {
    for (const operation of operations) {
      const {
        entry, destination, content
      } = operation;

      applied.push(operation);

      if (entry.operation === "delete") {
        if (operation.previous !== null) fs.unlinkSync(destination);
        removeEmpty(path.dirname(destination));
      } else {
        if (fs.existsSync(destination) &&
            fs.statSync(destination).isDirectory()) {
          removeTree(destination);
        }
        fs.mkdirSync(
          path.dirname(destination),
          { recursive: true }
        );
        fs.writeFileSync(destination, content);
        if (entry.mode) {
          fs.chmodSync(destination, parseInt(entry.mode, 8));
        }
      }

      console.log(
        `${entry.operation.toUpperCase()} ${entry.path}`
      );
    }

    console.log(
      `PASS: ADHDMaxx ${manifest.version} applied`
    );
  } catch (error) {
    console.error("Apply failed; attempting rollback");

    for (const operation of applied.reverse()) {
      try {
        if (operation.previous === null) {
          if (operation.entry.operation === "write" &&
              fs.existsSync(operation.destination) &&
              fs.statSync(operation.destination).isFile()) {
            fs.unlinkSync(operation.destination);
            removeEmpty(path.dirname(operation.destination));
          }
        } else {
          fs.mkdirSync(
            path.dirname(operation.destination),
            { recursive: true }
          );

          fs.writeFileSync(
            operation.destination,
            operation.previous
          );
          fs.chmodSync(operation.destination, operation.previousMode);
        }
      } catch (rollbackError) {
        console.error(
          `ROLLBACK FAILED: ${operation.entry.path}`,
          rollbackError.message
        );
      }
    }

    throw error;
  }
} catch (error) {
  console.error(`ERROR: ${error.message}`);
  process.exitCode = 1;
}