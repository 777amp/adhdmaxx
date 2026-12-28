## 0.63.12
- SDK document lists `host.fs.append`, `host.fs.size` and the ranged read.

## 0.63.11
- `host.fs.append`, `host.fs.size` and `host.fs.read(path, { offset, length })` for files past 10 MB (P-D3; fs capability 2). The data view opens and downloads them.
- Package limits: ZIP 20 MB, 50 MB unpacked (P-L01).

## 0.63.10
- Data view: download controls are above the file list; folders can be selected for ZIP downloads and contents can be copied (P-L03).
