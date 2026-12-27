// Drives the window of a process through accessibility. README.md has the commands.
import ApplicationServices
import Cocoa

func attr(_ e: AXUIElement, _ name: String) -> AnyObject? {
    var v: CFTypeRef?
    return AXUIElementCopyAttributeValue(e, name as CFString, &v) == .success ? v : nil
}
func str(_ e: AXUIElement, _ name: String) -> String {
    if let s = attr(e, name) as? String { return s }
    if let n = attr(e, name) as? NSNumber { return n.stringValue }
    return ""
}
func children(_ e: AXUIElement) -> [AXUIElement] { attr(e, "AXChildren") as? [AXUIElement] ?? [] }
func label(_ e: AXUIElement) -> String {
    [str(e, "AXTitle"), str(e, "AXDescription"), str(e, "AXValue")].filter { !$0.isEmpty }
        .joined(separator: " | ")
}
func walk(_ e: AXUIElement, _ depth: Int, _ visit: (AXUIElement, Int) -> Bool) -> Bool {
    if visit(e, depth) { return true }
    if depth > 60 { return false }
    for c in children(e) { if walk(c, depth + 1, visit) { return true } }
    return false
}
func roots(_ app: AXUIElement, menu: Bool) -> [AXUIElement] {
    if menu { return attr(app, "AXMenuBar").map { [$0 as! AXUIElement] } ?? [] }
    return attr(app, "AXWindows") as? [AXUIElement] ?? []
}
func matches(_ app: AXUIElement, _ role: String, _ text: String, menu: Bool) -> [AXUIElement] {
    var found: [AXUIElement] = []
    let exact = text.hasPrefix("=")
    let needle = exact ? String(text.dropFirst()) : text
    for r in roots(app, menu: menu) {
        _ = walk(r, 0) { e, _ in
            if role != "*" && str(e, "AXRole") != role { return false }
            let parts = [str(e, "AXTitle"), str(e, "AXDescription"), str(e, "AXValue"), str(e, "AXIdentifier"), str(e, "AXDOMIdentifier")]
            if needle.isEmpty || parts.contains(where: { exact ? $0 == needle : $0.contains(needle) }) {
                found.append(e)
            }
            return false
        }
    }
    return found
}
/// Waits for the element, as a page takes a moment to show after a start, an Exit or a reload.
func waitFor(_ app: AXUIElement, _ role: String, _ text: String, menu: Bool, count: Int = 1) -> [AXUIElement] {
    let end = Date().addingTimeInterval(10)
    while true {
        let found = matches(app, role, text, menu: menu)
        if found.count >= count || Date() > end { return found }
        usleep(250_000)
    }
}
let keyCodes: [String: CGKeyCode] = [
    "a": 0, "s": 1, "d": 2, "f": 3, "h": 4, "g": 5, "z": 6, "x": 7, "c": 8, "v": 9, "b": 11,
    "q": 12, "w": 13, "e": 14, "r": 15, "y": 16, "t": 17, "1": 18, "2": 19, "3": 20, "4": 21,
    "6": 22, "5": 23, "=": 24, "9": 25, "7": 26, "-": 27, "8": 28, "0": 29, "]": 30, "o": 31,
    "u": 32, "[": 33, "i": 34, "p": 35, "return": 36, "l": 37, "j": 38, "'": 39, "k": 40,
    ";": 41, "\\": 42, ",": 43, "/": 44, "n": 45, "m": 46, ".": 47, "tab": 48, "space": 49,
    "`": 50, "delete": 51, "escape": 53, "left": 123, "right": 124, "down": 125, "up": 126,
]
var global = false
func post(_ pid: pid_t, _ code: CGKeyCode, _ flags: CGEventFlags, _ text: String?) {
    let source = CGEventSource(stateID: .privateState)
    for down in [true, false] {
        let event = CGEvent(keyboardEventSource: source, virtualKey: code, keyDown: down)!
        event.flags = flags
        if let text {
            var chars = Array(text.utf16)
            event.keyboardSetUnicodeString(stringLength: chars.count, unicodeString: &chars)
        }
        if global {
            // The panel of the system is in another process, which only events of the session reach.
            guard NSWorkspace.shared.frontmostApplication?.processIdentifier == pid else {
                print("not frontmost; nothing sent"); exit(3)
            }
            event.post(tap: .cgSessionEventTap)
        } else {
            event.postToPid(pid)
        }
        usleep(12000)
    }
}

var args = Array(CommandLine.arguments.dropFirst())
var command = args.removeFirst()
if command == "gkey" || command == "gtype" { global = true; command.removeFirst() }
if command == "windows" {
    let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as! [[String: Any]]
    for w in list {
        let b = w["kCGWindowBounds"] as! [String: Any]
        print("\(w["kCGWindowOwnerPID"]!) \(w["kCGWindowOwnerName"] ?? "?") layer=\(w["kCGWindowLayer"]!) \(b["Width"]!)x\(b["Height"]!)")
    }
    exit(0)
}
let pid = pid_t(args.removeFirst())!
let app = AXUIElementCreateApplication(pid)
AXUIElementSetMessagingTimeout(app, 10)

switch command {
case "tree", "menu":
    let limit = args.first.flatMap { Int($0) } ?? 60
    for r in roots(app, menu: command == "menu") {
        _ = walk(r, 0) { e, depth in
            if depth > limit { return false }
            let role = str(e, "AXRole")
            let text = label(e)
            let sub = str(e, "AXSubrole")
            let focused = str(e, "AXFocused") == "1" ? " *focused*" : ""
            if role != "AXGroup" || !text.isEmpty || !focused.isEmpty || !sub.isEmpty {
                print(String(repeating: " ", count: min(depth, 30)) + role + (sub.isEmpty ? "" : "/" + sub) + (text.isEmpty ? "" : ": " + text) + focused)
            }
            return false
        }
    }
case "find", "press", "menupress", "focus":
    let role = args[0], text = args[1]
    let nth = args.count > 2 ? Int(args[2])! : 0
    let menu = command == "menupress"
    let found = command == "find" ? matches(app, role, text, menu: menu) : waitFor(app, role, text, menu: menu, count: nth + 1)
    if command == "find" {
        for e in found { print("\(str(e, "AXRole")): \(label(e))") }
        exit(found.isEmpty ? 1 : 0)
    }
    guard found.count > nth else { print("not found: \(role) \(text) (\(found.count))"); exit(1) }
    if command == "focus" {
        let r = AXUIElementSetAttributeValue(found[nth], "AXFocused" as CFString, kCFBooleanTrue)
        print("focus \(r == .success ? "ok" : "failed \(r.rawValue)")")
    } else {
        let r = AXUIElementPerformAction(found[nth], "AXPress" as CFString)
        print("press \(r == .success ? "ok" : "failed \(r.rawValue)") of \(found.count)")
    }
case "activate":
    let running = NSRunningApplication(processIdentifier: pid)!
    AXUIElementSetAttributeValue(app, "AXFrontmost" as CFString, kCFBooleanTrue)
    print("activate \(running.activate(options: [.activateAllWindows]))")
case "type":
    // Typed one character at a time, to this process only.
    for character in args[0] {
        post(pid, 0, [], String(character))
        usleep(args.count > 1 ? useconds_t(args[1])! * 1000 : 40000)
    }
case "key":
    var flags: CGEventFlags = []
    for m in args.dropFirst() {
        if m == "cmd" { flags.insert(.maskCommand) }
        if m == "shift" { flags.insert(.maskShift) }
        if m == "alt" { flags.insert(.maskAlternate) }
        if m == "ctrl" { flags.insert(.maskControl) }
    }
    post(pid, keyCodes[args[0]]!, flags, nil)
case "contextmenu":
    // contextmenu <role> <text> <item>: opens the menu of the right mouse button and presses an item.
    guard let element = waitFor(app, args[0], args[1], menu: false).first else { print("not found"); exit(1) }
    AXUIElementPerformAction(element, "AXShowMenu" as CFString)
    usleep(800_000)
    var items: [AXUIElement] = []
    _ = walk(app, 0) { e, _ in
        if str(e, "AXRole") == "AXMenuItem" && str(e, "AXTitle") == args[2] { items.append(e) }
        return false
    }
    guard let item = items.first else {
        post(pid, keyCodes["escape"]!, [], nil)
        print("no item \(args[2])"); exit(1)
    }
    print("press \(AXUIElementPerformAction(item, "AXPress" as CFString) == .success ? "ok" : "failed")")
case "close":
    guard let window = roots(app, menu: false).first, let button = attr(window, "AXCloseButton") else {
        print("no window"); exit(1)
    }
    AXUIElementPerformAction(button as! AXUIElement, "AXPress" as CFString)
default:
    print("unknown command")
    exit(2)
}
