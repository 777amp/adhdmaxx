"""Best-effort iOS diagnostics. Never use the outcome as a release gate."""
import json
import os
from pathlib import Path
import re
import shutil
import signal
import subprocess
import tempfile
import time
import traceback
import xml.etree.ElementTree as ET

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / "diagnostics-out"
FILES = "AdhdFoldersModule DocumentsWorkspace ImagePipeline InteractionView Jobs PaperService RichEditor Stream TransferTile"
HOST = "documents image paper interaction network storage runtime report"
STATES = ("passed", "failed", "skipped", "timed-out")


def execute(args, log, deadline, cwd=ROOT, stderr=None):
    if time.monotonic() >= deadline:
        return "timed-out"
    with log.open("wb") as stream:
        child = subprocess.Popen(args, cwd=cwd, stdout=stream, stderr=stderr or subprocess.STDOUT,
                                 start_new_session=True)
        try:
            return "passed" if child.wait(timeout=max(0, deadline-time.monotonic())) == 0 else "failed"
        except subprocess.TimeoutExpired:
            for sig in (signal.SIGTERM, signal.SIGKILL):
                try:
                    os.killpg(child.pid, sig)
                except ProcessLookupError:
                    break
                if sig == signal.SIGTERM:
                    time.sleep(0.4)
            child.wait(timeout=2)
            return "timed-out"


def node_cases(path):
    cases = {}
    # Preserve complete results if the process was killed before closing the XML.
    parser = ET.XMLPullParser(events=["end"])
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(65536), b""):
            parser.feed(chunk)
            for _, case in parser.read_events():
                if case.tag == "testcase":
                    state = "failed" if case.find("failure") is not None or case.find("error") is not None else (
                        "skipped" if case.find("skipped") is not None else "passed")
                    cases[f"{len(cases)+1} {case.get('name')}"] = state
    return cases


def device(data, requested):
    choices = []
    for runtime, devices in data["devices"].items():
        version = re.search(r"\.iOS-(\d+)-(\d+)", runtime)
        if not version:
            continue
        ios = tuple(map(int, version.groups()))
        for d in devices:
            if ios >= (16, 4) and d.get("isAvailable") and d["name"].startswith("iPhone"):
                if not requested or requested in (d["name"], d["udid"]):
                    choices.append((d["state"] == "Booted", ios, d))
    return max(choices, key=lambda v: v[:2])[2] if choices else None


def native_cases(log, names, phase):
    cases = dict.fromkeys(names, "skipped")
    started = set()
    completed = set()
    with log.open(errors="replace") as stream:
        for line in stream:
            match = re.search(r"Test Case '-\[\S+ (test\w+)\]' (started|passed|failed|skipped)", line)
            if not match or match[1] not in cases:
                continue
            name, state = match.groups()
            if state == "started":
                started.add(name)
            else:
                completed.add(name)
                started.discard(name)
                cases[name] = state
    for name in started:
        cases[name] = "timed-out" if phase == "timed-out" else "failed"
    if phase == "passed" and (started or not completed or completed != set(names)):
        phase = "incomplete"
    return cases, phase


def stage(work):
    shutil.copy(HERE / "Package.swift", work)
    (work / "Sources").mkdir()
    (work / "Tests").mkdir()
    shutil.copy(HERE / "NativeTests.swift", work / "Tests")
    for source in FILES.split():
        shutil.copy(ROOT / "modules/adhd-folders/ios" / (source+".swift"), work / "Sources")


def simulator(deadline, cases):
    if not shutil.which("xcodebuild") or not shutil.which("xcrun"):
        return cases, "no-xcode"
    listing = OUT / "devices.json"
    status = execute(["xcrun", "simctl", "list", "devices", "available", "--json"], listing, deadline)
    if status != "passed":
        return cases, status
    target = device(json.loads(listing.read_text()), os.getenv("IOS_SIMULATOR"))
    if not target:
        return cases, "no-simulator"
    with tempfile.TemporaryDirectory(prefix="adhd-xctest-") as directory:
        work = Path(directory)
        stage(work)
        log = OUT / "xcodebuild.log"
        bundle = work / "Native.xcresult"
        uid = target["udid"]
        try:
            status = execute(["xcodebuild", "test", "-scheme", "NativeDiagnostics",
                              "-destination", "platform=iOS Simulator,id="+uid,
                              "-derivedDataPath", str(work / "DerivedData"),
                              "-parallel-testing-enabled", "NO", "-resultBundlePath", str(bundle)],
                             log, deadline, work)
            return native_cases(log, cases, status) if log.exists() else (cases, status)
        finally:
            if target["state"] == "Shutdown":
                execute(["xcrun", "simctl", "shutdown", uid], OUT / "shutdown.log", time.monotonic()+6)
            if bundle.exists():
                archive = OUT / "Native.xcresult.zip"
                if execute(["ditto", "-c", "-k", "--keepParent", str(bundle), str(archive)],
                           OUT / "archive.log", time.monotonic()+12) != "passed":
                    archive.unlink(missing_ok=True)


def report(phases, suites):
    counts = [sum(s == state for cases in suites.values() for s in cases.values()) for state in STATES]
    outcomes = set(phases.values())
    if "timed-out" in outcomes or counts[3]:
        status = "timed-out"
    elif counts[1] or outcomes.intersection({"failed", "incomplete", "error"}):
        status = "failed"
    elif not counts[0]:
        status = "skipped"
    elif outcomes - {"passed", "disabled"}:
        status = "partial"
    else:
        status = "passed"
    summary = f"Diagnostics {status} | %d passed, %d failed, %d skipped, %d timed out" % tuple(counts)
    print(summary, phases)
    (OUT / "summary.txt").write_text(summary+"\n")
    (OUT / "results.json").write_text(json.dumps(dict(summary=summary, phases=phases, cases=suites), indent=2))
    xml = ET.Element("testsuites")
    for suite, cases in suites.items():
        states = list(cases.values())
        group = ET.SubElement(xml, "testsuite", name=suite, tests=str(len(states)),
                              failures=str(states.count("failed")), errors=str(states.count("timed-out")),
                              skipped=str(states.count("skipped")))
        for name, state in cases.items():
            item = ET.SubElement(group, "testcase", classname=suite, name=name)
            if state != "passed":
                ET.SubElement(item, {"failed":"failure", "skipped":"skipped", "timed-out":"error"}[state],
                              message=state+" ("+phases[suite]+")", type=state)
    ET.ElementTree(xml).write(OUT / "junit.xml", encoding="utf-8", xml_declaration=True)
    for key, value in [("GITHUB_STEP_SUMMARY", summary), ("GITHUB_OUTPUT", "slug="+status+"-"+"-".join(map(str, counts)))]:
        if os.getenv(key):
            with open(os.environ[key], "a") as stream:
                print(value, file=stream)
    return summary


def main():
    OUT.mkdir(exist_ok=True)
    # A second local run must never publish a previous bundle or report.
    for name in ("summary.txt", "results.json", "junit.xml", "host.xml", "host.log", "xcodebuild.log",
                 "Native.xcresult.zip", "devices.json", "errors.log", "archive.log", "shutdown.log"):
        (OUT / name).unlink(missing_ok=True)
    mode = os.getenv("IOS_DIAGNOSTICS") or "all"
    try:
        seconds = int(os.getenv("IOS_DIAGNOSTICS_TIMEOUT") or 180)
    except ValueError:
        seconds = 180
    remaining = 65*60 - max(0, time.time()-float(os.getenv("DIAG_START") or time.time()))
    budget = min(remaining, max(5, min(480, seconds)))
    deadline = time.monotonic()+budget
    suites = {"host": {}, "native": dict.fromkeys(re.findall(r"func (test\w+)\(", (HERE/"NativeTests.swift").read_text()), "skipped")}
    phases = {}
    for suite in suites:
        if mode not in ("all", "host", "native", "off"):
            phases[suite] = "error"
        elif mode not in ("all", suite):
            phases[suite] = "disabled"
            suites[suite] = {}
        elif budget < 5:
            phases[suite] = "release-reserve"
        else:
            try:
                if suite == "host":
                    xml = OUT / "host.xml"
                    with (OUT / "host.log").open("wb") as errors:
                        phases[suite] = execute(["node", "--experimental-strip-types", "--test",
                            "--test-reporter=junit", *["tests/"+n+".test.ts" for n in HOST.split()]],
                            xml, min(deadline, time.monotonic()+60), stderr=errors)
                    suites[suite] = node_cases(xml)
                    if phases[suite] == "passed" and not suites[suite]:
                        phases[suite] = "incomplete"
                else:
                    suites[suite], phases[suite] = simulator(deadline, suites[suite])
            except Exception:
                with (OUT / "errors.log").open("a") as stream:
                    traceback.print_exc(file=stream)
                phases[suite] = "error"
    report(phases, suites)


if __name__ == "__main__":
    main()
