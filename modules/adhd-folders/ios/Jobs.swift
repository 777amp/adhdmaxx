import Foundation

private let maxRunning = 2
private let maxKept = 20

/// Progress and cancellation of one job. Safe to use from any thread.
final class Job {
  private let lock = NSLock()
  private var state = "running"
  private var done: Int64 = 0
  private var total: Int64 = 0
  private var extra: [String: Any] = [:]
  private var cancelled = false

  private func locked<T>(_ body: () -> T) -> T {
    lock.lock()
    defer { lock.unlock() }
    return body()
  }

  func cancel() { locked { cancelled = true } }
  func expect(_ bytes: Int64) { locked { total = bytes } }
  func advance(_ bytes: Int) throws {
    let stop = locked { () -> Bool in
      done += Int64(bytes)
      return cancelled
    }
    if stop { throw fail("cancelled", "Cancelled") }
  }
  func check() throws { try advance(0) }
  func finish(_ result: Result<Any, Error>) {
    locked {
      switch result {
      case .success(let value):
        state = "done"
        extra = ["result": value]
      case .failure(let error):
        let code = (error as? FolderError)?.code ?? "failed"
        state = code == "cancelled" ? "cancelled" : "failed"
        extra = ["code": code, "error": (error as? FolderError)?.reason ?? error.localizedDescription]
      }
    }
  }
  var running: Bool { locked { state == "running" } }
  var status: [String: Any] {
    locked { extra.merging(["state": state, "done": done, "total": total]) { a, _ in a } }
  }
}

final class Jobs {
  private let lock = NSLock()
  private var jobs: [String: Job] = [:]
  private var order: [String] = []
  private let queue: OperationQueue = {
    let queue = OperationQueue()
    queue.maxConcurrentOperationCount = maxRunning
    queue.qualityOfService = .userInitiated
    return queue
  }()

  func start(_ work: @escaping (Job) throws -> Any) throws -> String {
    lock.lock()
    defer { lock.unlock() }
    while order.count >= maxKept, let old = order.first(where: { jobs[$0]?.running == false }) {
      order.removeAll { $0 == old }
      jobs[old] = nil
    }
    if order.count >= maxKept { throw fail("limit", "Too many jobs") }
    let id = UUID().uuidString
    let job = Job()
    jobs[id] = job
    order.append(id)
    // A cancelled job still runs its closure, which fails at the first check and releases its scope.
    queue.addOperation { job.finish(Result { try work(job) }) }
    return id
  }

  private func find(_ id: String) -> Job? {
    lock.lock()
    defer { lock.unlock() }
    return jobs[id]
  }

  func status(_ id: String) throws -> [String: Any] {
    guard let job = find(id) else { throw fail("invalid", "No such job") }
    return job.status
  }

  func cancel(_ id: String) { find(id)?.cancel() }
}
