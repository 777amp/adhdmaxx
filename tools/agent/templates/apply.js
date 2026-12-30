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
      if (error.code !== "ENOENT") throw error;
    }
  }

  return target;
}

function readExisting(file) {
  try {
    return fs.readFileSync(file);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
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

  if (currentVersion !== manifest.baseVersion) {
    fail(
      `Expected ${manifest.baseVersion}, ` +
      `found ${currentVersion}`
    );
  }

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

    if (actualHash !== entry.before) {
      fail(`Base content mismatch: ${entry.path}`);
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
      content
    });
  }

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
        fs.unlinkSync(destination);
      } else {
        fs.mkdirSync(
          path.dirname(destination),
          { recursive: true }
        );
        fs.writeFileSync(destination, content);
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
          fs.rmSync(operation.destination, {
            force: true
          });
        } else {
          fs.mkdirSync(
            path.dirname(operation.destination),
            { recursive: true }
          );

          fs.writeFileSync(
            operation.destination,
            operation.previous
          );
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