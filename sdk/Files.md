# On My iPhone → ADHDMaxx

Build and install the native IPA over your current installation. Keep the same bundle ID and signing identity. Back up important projects before upgrading. Deleting ADHDMaxx can delete these files.

**Private upgrade option.** Older builds kept SQLite in Documents. iOS can display that directory between installation and first launch. To avoid that window, build once with both sharing flags set to false in app.json, launch that build with the new JS, check migration on Home, then restore both flags to true and rebuild. Do not run an older JS bundle or IPA against migrated records.

Home checks Files on focus and foreground and listens for provider changes while visible. Reopen Home if the provider misses an event. Use Add or Review for external projects. Approving an edit retains that installation's permissions. A running guest keeps its loaded code until restarted. The Shortcuts engine uses its private last published snapshot.

- mini-apps/<id> and scripts/<id> hold manifest.json, main.js or main.ts and relative project files. Standalone scripts/foo.js and scripts/foo.ts also work. Keep loose scripts single-file. Use a project folder for dependencies. Remove stale manifest integrity checks after intentional external edits.
- host.fs.write('notes/a.txt', 'hello') writes user-data/<id>/notes/a.txt. Keep using relative UTF-8 paths and Allow storage. Files builds snapshot the namespace in memory, up to 100 MB encoded as original bytes. Very large legacy datasets may require reducing their size before upgrading. Invalid paths or conflicting data stop migration. Move the conflicting destination aside and return to Home. The original source record or legacy data is retained until a successful write. Migration commits per project and per data namespace.
- Use host.folders.pick() with Allow folders for shared libraries, assets and documents. Existing bookmarks remain private. Bundled libraries stay inside their project. The package cache is private.
- Project ZIP and workspace exports go to exports with unique names. Uninstalling a project moves its files there. Delete archives manually when no longer needed.
- host.storage, SQL, KV, runtime state and Keychain are private. Anything in source or host.fs, including hardcoded tokens, is visible. Use host.secrets for credentials.

## Device checks pending

1. On the old build create two projects with distinct same-name files, a secret, a storage value and a script. Upgrade in place. Verify the same IDs, workspace, permissions, data, and script output across two launches.
2. In Files verify all seven folders and no SQLite or private state. Edit main.js externally. Verify Home shows Review, stale saves fail, and the next run after approval uses the new code.
3. Add a manifest project and a loose script. Run both. Rename one without editing, review, and check its ID. Delete a project in Files and confirm Home reports it missing. Restore it.
4. Edit user-data externally, verify reads after force quit, test denied storage and ../ paths, and verify a second project cannot read the first through host.fs. Check shared folder bookmarks after relaunch.
5. Test a conflicting destination, interrupted migration and retry with disposable data. Verify original files remain. Export twice and verify both copies.
