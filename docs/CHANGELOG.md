## 0.63.5
- Long-press an app, then Data: browse, export and delete its storage, files, database and run state; delete secrets by name (P-L03).

## 0.63.4
- Each app is saved in its own record (P-D2, part). Going back to 0.63.3 would not read the moved library.
- Testing: the saved-data check has its Run button.

## 0.63.3
- Saved data: 200 MB storage and 500 MB files per app, 10 MB per call, kept as SQLite rows. SQL databases about 1 GB (P-D1). Older data moves on first use.
