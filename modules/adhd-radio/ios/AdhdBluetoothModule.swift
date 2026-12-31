// N-D06: Bluetooth LE central. Foreground only. A connection belongs to one mini-app and ends with its run.
// All state is confined to one serial queue. One operation per device at a time.
import CoreBluetooth
import ExpoModulesCore

private let operationTimeout = 15.0
private let bufferMax = 100

public class AdhdBluetoothModule: Module {
  private let ble = Ble()

  public func definition() -> ModuleDefinition {
    Name("AdhdBluetooth")

    AsyncFunction("state") { (app: String, promise: Promise) in
      self.ble.whenKnown(app, promise) { promise.resolve(self.ble.stateName()) }
    }
    AsyncFunction("scan") { (app: String, services: [String], seconds: Double, promise: Promise) in
      self.ble.whenOn(app, promise) { self.ble.scan(app, services, seconds, promise) }
    }
    AsyncFunction("connect") { (app: String, id: String, promise: Promise) in
      self.ble.whenOn(app, promise) { self.ble.connect(app, id, promise) }
    }
    AsyncFunction("read") { (app: String, id: String, service: String, characteristic: String, promise: Promise) in
      self.ble.whenOn(app, promise) { self.ble.read(app, id, service, characteristic, promise) }
    }
    AsyncFunction("write") { (app: String, id: String, service: String, characteristic: String, data: String, response: Bool, promise: Promise) in
      self.ble.whenOn(app, promise) { self.ble.write(app, id, service, characteristic, data, response, promise) }
    }
    AsyncFunction("subscribe") { (app: String, id: String, service: String, characteristic: String, promise: Promise) in
      self.ble.whenOn(app, promise) { self.ble.subscribe(app, id, service, characteristic, promise) }
    }
    AsyncFunction("changes") { (app: String, id: String, service: String, characteristic: String, promise: Promise) in
      self.ble.queue.async { self.ble.changes(app, id, service, characteristic, promise) }
    }
    AsyncFunction("disconnect") { (app: String, id: String, promise: Promise) in
      self.ble.queue.async {
        if let uuid = UUID(uuidString: id), self.ble.links[uuid]?.app == app { self.ble.drop(uuid, "Disconnected") }
        promise.resolve(nil)
      }
    }
    Function("releaseApp") { (app: String) in
      self.ble.queue.async { self.ble.releaseApp(app) }
    }
    OnDestroy {
      self.ble.queue.async { self.ble.close() }
    }
  }
}

private final class Pending {
  let kind: String
  let key: String
  let promise: Promise
  init(_ kind: String, _ key: String, _ promise: Promise) {
    self.kind = kind
    self.key = key
    self.promise = promise
  }
}

private final class Link {
  let app: String
  let peripheral: CBPeripheral
  var pending: Pending?
  var undiscovered = 0
  var buffers: [String: [String]] = [:]
  init(_ app: String, _ peripheral: CBPeripheral) {
    self.app = app
    self.peripheral = peripheral
  }
}

private final class Scan {
  let app: String
  let promise: Promise
  var found: [UUID: [String: Any]] = [:]
  init(_ app: String, _ promise: Promise) {
    self.app = app
    self.promise = promise
  }
}

private final class Ble: NSObject, CBCentralManagerDelegate, CBPeripheralDelegate {
  let queue = DispatchQueue(label: "adhd.bluetooth")
  var links: [UUID: Link] = [:]
  private var manager: CBCentralManager?
  private var seen: [UUID: CBPeripheral] = [:]
  private var current: Scan?
  private var waiting: [UUID: (app: String, promise: Promise, run: () -> Void)] = [:]

  // Creating the manager shows the iOS permission prompt, so it waits for the first call.
  private var central: CBCentralManager {
    if let manager { return manager }
    let made = CBCentralManager(delegate: self, queue: queue)
    manager = made
    return made
  }

  func stateName() -> String {
    switch central.state {
    case .poweredOn: return "on"
    case .poweredOff: return "off"
    case .unauthorized: return "denied"
    case .unsupported: return "unsupported"
    default: return "unknown"
    }
  }

  /// Runs `next` once iOS has reported the radio state. A run that ended meanwhile is not resumed.
  func whenKnown(_ app: String, _ promise: Promise, _ next: @escaping () -> Void) {
    queue.async {
      if self.central.state != .unknown && self.central.state != .resetting { return next() }
      let token = UUID()
      self.waiting[token] = (app, promise, next)
      self.queue.asyncAfter(deadline: .now() + 60) { [weak self] in
        self?.waiting.removeValue(forKey: token)?.promise.reject("bluetooth", "Bluetooth did not become ready")
      }
    }
  }

  func whenOn(_ app: String, _ promise: Promise, _ next: @escaping () -> Void) {
    whenKnown(app, promise) {
      switch self.central.state {
      case .poweredOn: next()
      case .unauthorized: promise.reject("permission", "Bluetooth access is off. Allow it for ADHDMaxx in iOS Settings.")
      case .poweredOff: promise.reject("bluetooth", "Bluetooth is off")
      default: promise.reject("bluetooth", "Bluetooth is not available")
      }
    }
  }

  func scan(_ app: String, _ services: [String], _ seconds: Double, _ promise: Promise) {
    if current != nil { return promise.reject("bluetooth", "A scan is already running") }
    let scan = Scan(app, promise)
    current = scan
    let wanted = services.map { CBUUID(string: $0) }
    central.scanForPeripherals(withServices: wanted.isEmpty ? nil : wanted, options: nil)
    queue.asyncAfter(deadline: .now() + seconds) { [weak self, weak scan] in
      guard let self, let scan, self.current === scan else { return }
      self.current = nil
      self.central.stopScan()
      let list = scan.found.values.sorted { ($0["rssi"] as? Int ?? -999) > ($1["rssi"] as? Int ?? -999) }
      scan.promise.resolve(Array(list.prefix(100)))
    }
  }

  func connect(_ app: String, _ id: String, _ promise: Promise) {
    guard let uuid = UUID(uuidString: id) else { return promise.reject("invalid", "Unknown device id") }
    if let link = links[uuid] {
      if link.app != app { return promise.reject("bluetooth", "Another mini-app is using this device") }
      if link.pending != nil { return promise.reject("bluetooth", "This device is busy") }
      return promise.resolve(describe(link.peripheral))
    }
    if links.values.filter({ $0.app == app }).count >= 4 { return promise.reject("limit", "At most 4 connections per mini-app") }
    guard let peripheral = seen[uuid] ?? central.retrievePeripherals(withIdentifiers: [uuid]).first else {
      return promise.reject("invalid", "Unknown device. Scan again.")
    }
    let link = Link(app, peripheral)
    links[uuid] = link
    peripheral.delegate = self
    begin(link, "connect", "", promise)
    central.connect(peripheral, options: nil)
  }

  func read(_ app: String, _ id: String, _ service: String, _ characteristic: String, _ promise: Promise) {
    guard let (link, target) = find(app, id, service, characteristic, promise) else { return }
    if !target.properties.contains(.read) { return promise.reject("invalid", "This characteristic cannot be read") }
    begin(link, "read", key(target), promise)
    link.peripheral.readValue(for: target)
  }

  func write(_ app: String, _ id: String, _ service: String, _ characteristic: String, _ data: String, _ response: Bool, _ promise: Promise) {
    guard let (link, target) = find(app, id, service, characteristic, promise) else { return }
    guard let bytes = Data(base64Encoded: data) else { return promise.reject("invalid", "Data must be base64") }
    let type: CBCharacteristicWriteType = response ? .withResponse : .withoutResponse
    if !target.properties.contains(response ? .write : .writeWithoutResponse) {
      return promise.reject("invalid", response ? "This characteristic cannot be written with a response" : "This characteristic cannot be written without a response")
    }
    if bytes.count > link.peripheral.maximumWriteValueLength(for: type) { return promise.reject("limit", "Too many bytes for one write to this device") }
    if response {
      begin(link, "write", key(target), promise)
      link.peripheral.writeValue(bytes, for: target, type: type)
    } else {
      link.peripheral.writeValue(bytes, for: target, type: type)
      promise.resolve(nil)
    }
  }

  func subscribe(_ app: String, _ id: String, _ service: String, _ characteristic: String, _ promise: Promise) {
    guard let (link, target) = find(app, id, service, characteristic, promise) else { return }
    if target.properties.isDisjoint(with: [.notify, .indicate]) { return promise.reject("invalid", "This characteristic does not send changes") }
    let name = key(target)
    if link.buffers[name] != nil { return promise.resolve(nil) }
    link.buffers[name] = []
    begin(link, "subscribe", name, promise)
    link.peripheral.setNotifyValue(true, for: target)
  }

  func changes(_ app: String, _ id: String, _ service: String, _ characteristic: String, _ promise: Promise) {
    guard let uuid = UUID(uuidString: id), let link = links[uuid], link.app == app else { return promise.reject("invalid", "Not connected") }
    guard let target = lookup(link.peripheral, service, characteristic), let values = link.buffers[key(target)] else {
      return promise.reject("invalid", "Subscribe first")
    }
    link.buffers[key(target)] = []
    promise.resolve(values)
  }

  func drop(_ uuid: UUID, _ reason: String) {
    guard let link = links.removeValue(forKey: uuid) else { return }
    link.pending?.promise.reject("bluetooth", reason)
    link.pending = nil
    if manager?.state == .poweredOn { central.cancelPeripheralConnection(link.peripheral) }
  }

  func releaseApp(_ app: String) {
    for (token, entry) in waiting where entry.app == app {
      waiting[token] = nil
      entry.promise.reject("cancelled", "The run ended")
    }
    if let scan = current, scan.app == app {
      current = nil
      manager?.stopScan()
      scan.promise.reject("cancelled", "The run ended")
    }
    for (uuid, link) in links where link.app == app { drop(uuid, "The run ended") }
  }

  func close() {
    for entry in waiting.values { entry.promise.reject("cancelled", "The app is closing") }
    waiting.removeAll()
    if current != nil { manager?.stopScan() }
    reset("The app is closing")
  }

  func reset(_ reason: String) {
    for uuid in Array(links.keys) { drop(uuid, reason) }
    if let scan = current {
      current = nil
      scan.promise.reject("bluetooth", reason)
    }
    seen = [:]
  }

  private func begin(_ link: Link, _ kind: String, _ key: String, _ promise: Promise) {
    let operation = Pending(kind, key, promise)
    link.pending = operation
    let uuid = link.peripheral.identifier
    queue.asyncAfter(deadline: .now() + operationTimeout) { [weak self, weak link, weak operation] in
      guard let self, let link, let operation, self.links[uuid] === link, link.pending === operation else { return }
      // A late answer could be mistaken for the next operation's, so the connection ends.
      self.drop(uuid, "The device did not answer in time. Connect again.")
    }
  }

  private func finish(_ link: Link, _ kind: String, _ error: Error?, _ value: Any?) {
    guard let operation = link.pending, operation.kind == kind else { return }
    link.pending = nil
    if let error { return operation.promise.reject("bluetooth", error.localizedDescription) }
    operation.promise.resolve(value)
  }

  private func find(_ app: String, _ id: String, _ service: String, _ characteristic: String, _ promise: Promise) -> (Link, CBCharacteristic)? {
    guard let uuid = UUID(uuidString: id), let link = links[uuid], link.app == app else {
      promise.reject("invalid", "Not connected")
      return nil
    }
    if link.pending != nil {
      promise.reject("bluetooth", "This device is busy")
      return nil
    }
    guard let target = lookup(link.peripheral, service, characteristic) else {
      promise.reject("invalid", "No such service or characteristic")
      return nil
    }
    return (link, target)
  }

  private func lookup(_ peripheral: CBPeripheral, _ service: String, _ characteristic: String) -> CBCharacteristic? {
    let parent = peripheral.services?.first { $0.uuid == CBUUID(string: service) }
    return parent?.characteristics?.first { $0.uuid == CBUUID(string: characteristic) }
  }

  private func key(_ characteristic: CBCharacteristic) -> String {
    "\(characteristic.service?.uuid.uuidString ?? "")/\(characteristic.uuid.uuidString)"
  }

  private func describe(_ peripheral: CBPeripheral) -> [[String: Any]] {
    (peripheral.services ?? []).map { service -> [String: Any] in
      let characteristics: [[String: Any]] = (service.characteristics ?? []).map { c in
        [
          "uuid": c.uuid.uuidString,
          "read": c.properties.contains(.read),
          "write": c.properties.contains(.write),
          "writeWithoutResponse": c.properties.contains(.writeWithoutResponse),
          "notify": !c.properties.isDisjoint(with: [.notify, .indicate]),
        ]
      }
      return ["uuid": service.uuid.uuidString, "characteristics": characteristics]
    }
  }

  func centralManagerDidUpdateState(_ central: CBCentralManager) {
    if central.state == .unknown || central.state == .resetting {
      reset("Bluetooth restarted")
      return
    }
    if central.state != .poweredOn { reset("Bluetooth is not available") }
    let ready = Array(waiting.values)
    waiting = [:]
    ready.forEach { $0.run() }
  }

  func centralManager(_ central: CBCentralManager, didDiscover peripheral: CBPeripheral, advertisementData: [String: Any], rssi RSSI: NSNumber) {
    guard let scan = current else { return }
    let uuid = peripheral.identifier
    if seen.count >= 512, seen[uuid] == nil, let oldest = seen.keys.first { seen.removeValue(forKey: oldest) }
    seen[uuid] = peripheral
    let name = advertisementData[CBAdvertisementDataLocalNameKey] as? String ?? peripheral.name ?? ""
    let services = (advertisementData[CBAdvertisementDataServiceUUIDsKey] as? [CBUUID] ?? []).map { $0.uuidString }
    scan.found[uuid] = ["id": uuid.uuidString, "name": name, "rssi": RSSI.intValue, "services": services]
  }

  func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) {
    if links[peripheral.identifier] == nil { return central.cancelPeripheralConnection(peripheral) }
    peripheral.discoverServices(nil)
  }

  func centralManager(_ central: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: Error?) {
    drop(peripheral.identifier, error?.localizedDescription ?? "Could not connect")
  }

  func centralManager(_ central: CBCentralManager, didDisconnectPeripheral peripheral: CBPeripheral, error: Error?) {
    // A late report for an earlier connection must not end a new one.
    if peripheral.state == .connected || peripheral.state == .connecting { return }
    drop(peripheral.identifier, error?.localizedDescription ?? "The device disconnected")
  }

  func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) {
    let uuid = peripheral.identifier
    guard let link = links[uuid], link.pending?.kind == "connect" else { return }
    if let error { return drop(uuid, error.localizedDescription) }
    let services = peripheral.services ?? []
    link.undiscovered = services.count
    if services.isEmpty { return finish(link, "connect", nil, describe(peripheral)) }
    services.forEach { peripheral.discoverCharacteristics(nil, for: $0) }
  }

  func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
    let uuid = peripheral.identifier
    guard let link = links[uuid], link.pending?.kind == "connect" else { return }
    if let error { return drop(uuid, error.localizedDescription) }
    link.undiscovered -= 1
    if link.undiscovered <= 0 { finish(link, "connect", nil, describe(peripheral)) }
  }

  func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: Error?) {
    guard let link = links[peripheral.identifier] else { return }
    let name = key(characteristic)
    let value = (characteristic.value ?? Data()).base64EncodedString()
    if link.pending?.kind == "read" && link.pending?.key == name { return finish(link, "read", error, value) }
    guard error == nil, var values = link.buffers[name] else { return }
    values.append(value)
    link.buffers[name] = Array(values.suffix(bufferMax))
  }

  func peripheral(_ peripheral: CBPeripheral, didWriteValueFor characteristic: CBCharacteristic, error: Error?) {
    guard let link = links[peripheral.identifier], link.pending?.key == key(characteristic) else { return }
    finish(link, "write", error, nil)
  }

  func peripheral(_ peripheral: CBPeripheral, didUpdateNotificationStateFor characteristic: CBCharacteristic, error: Error?) {
    let name = key(characteristic)
    guard let link = links[peripheral.identifier], link.pending?.key == name else { return }
    if error != nil { link.buffers[name] = nil }
    finish(link, "subscribe", error, nil)
  }
}
