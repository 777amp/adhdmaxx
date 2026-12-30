## 0.71.2
- Fix: the Bluetooth connect test failed with `device.id` undefined after picking a device. JS only.

## 0.71.1
- Fix: the Bluetooth connect test lists every device found. `host.ui.choose` takes up to 100 options (was 20). JS only.

## 0.71.0
- `host.bluetooth` (N-D06): scan, connect, read, write, subscribe. `host.network` (N-D02): status and local discovery. New Bluetooth and Local network permissions. Manifest schema now accepts `folders`. Needs a new IPA.
