import AppKit
import WebKit

// Orbit uses the existing HTTPS origin; no local server, credentials or privileged bridge.
@MainActor
final class OrbitDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, NSMenuDelegate {
    private let home = URL(string: "https://nexos.gtadeusz.workers.dev/")!
    private var window: NSWindow!
    private var web: WKWebView!
    private var failureLabel: NSTextField!
    private var retryButton: NSButton!
    private var failureView: NSStackView!
    private var loading: NSProgressIndicator!

    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1320, height: 850),
                          styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = "Orbit"
        window.minSize = NSSize(width: 760, height: 560)
        window.isReleasedWhenClosed = false
        window.center()
        let root = NSView()
        root.wantsLayer = true
        root.layer?.backgroundColor = NSColor(srgbRed: 0.047, green: 0.063, blue: 0.106, alpha: 1).cgColor
        web.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(web)
        failureLabel = NSTextField(wrappingLabelWithString: "Não foi possível abrir o Orbit.")
        failureLabel.alignment = .center
        failureLabel.textColor = .white
        failureLabel.font = .systemFont(ofSize: 17, weight: .medium)
        retryButton = NSButton(title: "Tentar novamente", target: self, action: #selector(reloadHome))
        let browser = NSButton(title: "Abrir no navegador", target: self, action: #selector(openBrowser))
        failureView = NSStackView(views: [failureLabel, retryButton, browser])
        failureView.orientation = .vertical
        failureView.spacing = 12
        failureView.alignment = .centerX
        failureView.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(failureView)
        failureView.isHidden = true
        loading = NSProgressIndicator()
        loading.style = .spinning
        loading.controlSize = .small
        loading.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(loading)
        NSLayoutConstraint.activate([
            web.leadingAnchor.constraint(equalTo: root.leadingAnchor), web.trailingAnchor.constraint(equalTo: root.trailingAnchor),
            web.topAnchor.constraint(equalTo: root.topAnchor), web.bottomAnchor.constraint(equalTo: root.bottomAnchor),
            failureView.centerXAnchor.constraint(equalTo: root.centerXAnchor), failureView.centerYAnchor.constraint(equalTo: root.centerYAnchor),
            failureView.widthAnchor.constraint(lessThanOrEqualTo: root.widthAnchor, multiplier: 0.75),
            loading.trailingAnchor.constraint(equalTo: root.trailingAnchor, constant: -15),
            loading.topAnchor.constraint(equalTo: root.topAnchor, constant: 12)
        ])
        window.contentView = root
        installMenu()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        reloadHome()
        OrbitUpdater.shared.start()
    }

    private func installMenu() {
        let main = NSMenu()
        let appItem = NSMenuItem()
        main.addItem(appItem)
        let app = NSMenu(title: "Orbit")
        appItem.submenu = app
        app.delegate = self
        app.addItem(withTitle: "Sobre o Orbit", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        app.addItem(.separator())
        let update = app.addItem(withTitle: "Buscar atualizações…", action: #selector(checkUpdates), keyEquivalent: "")
        update.target = self
        update.image = NSImage(systemSymbolName: "arrow.triangle.2.circlepath", accessibilityDescription: nil)
        let automatic = app.addItem(withTitle: "Buscar atualizações automaticamente", action: #selector(toggleUpdates), keyEquivalent: "")
        automatic.target = self
        automatic.tag = 803
        automatic.image = NSImage(systemSymbolName: "clock.arrow.circlepath", accessibilityDescription: nil)
        app.addItem(.separator())
        let browser = app.addItem(withTitle: "Abrir no navegador", action: #selector(openBrowser), keyEquivalent: "")
        browser.target = self
        app.addItem(.separator())
        app.addItem(withTitle: "Encerrar Orbit", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let viewItem = NSMenuItem()
        main.addItem(viewItem)
        let view = NSMenu(title: "Visualização")
        viewItem.submenu = view
        let refresh = view.addItem(withTitle: "Recarregar", action: #selector(reloadPage), keyEquivalent: "r")
        refresh.target = self
        let back = view.addItem(withTitle: "Voltar", action: #selector(goBack), keyEquivalent: "[")
        back.target = self
        NSApp.mainMenu = main
    }

    func menuNeedsUpdate(_ menu: NSMenu) {
        menu.item(withTag: 803)?.state = OrbitUpdater.shared.automatic ? .on : .off
    }
    @objc private func checkUpdates() { OrbitUpdater.shared.check(manual: true) }
    @objc private func toggleUpdates() { OrbitUpdater.shared.toggleAutomatic() }

    @objc private func reloadHome() { showLoading(); web.load(URLRequest(url: home)) }
    @objc private func reloadPage() { if web.url == nil { reloadHome() } else { showLoading(); web.reload() } }
    @objc private func goBack() { if web.canGoBack { web.goBack() } }
    @objc private func openBrowser() { NSWorkspace.shared.open(web.url.flatMap { trusted($0) ? $0 : nil } ?? home) }

    private func trusted(_ url: URL) -> Bool {
        url.scheme == "https" && url.host == home.host && (url.port == nil || url.port == 443) && url.user == nil && url.password == nil
    }
    private func showLoading() { failureView.isHidden = true; web.isHidden = false; loading.startAnimation(nil) }
    private func failed(_ error: Error) {
        guard (error as NSError).code != NSURLErrorCancelled else { return }
        loading.stopAnimation(nil)
        web.isHidden = true
        failureLabel.stringValue = "Não foi possível abrir o Orbit. Verifique sua conexão e tente novamente."
        failureView.isHidden = false
    }
    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { showLoading() }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { loading.stopAnimation(nil); failureView.isHidden = true; web.isHidden = false }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { failed(error) }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { failed(error) }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { failed(NSError(domain: "Orbit", code: 1)) }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
        if navigationAction.targetFrame?.isMainFrame == false { decisionHandler(.allow); return }
        if trusted(url) {
            if navigationAction.targetFrame == nil { webView.load(navigationAction.request); decisionHandler(.cancel) }
            else { decisionHandler(.allow) }
        } else {
            // Explicit user links can open outside the app; no automatic execution of custom schemes.
            if navigationAction.navigationType == .linkActivated && ["https", "http"].contains(url.scheme ?? "") {
                NSWorkspace.shared.open(url)
            }
            decisionHandler(.cancel)
        }
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}

@main
struct OrbitMain {
    @MainActor static func main() {
        let app = NSApplication.shared
        let delegate = OrbitDelegate()
        app.delegate = delegate
        app.setActivationPolicy(.regular)
        app.run()
    }
}
