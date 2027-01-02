// instApped iOS template. © 2026 instApped. All rights reserved.
// One file, compiled by scripts/ios/build.py with the options from instapped.json in the app bundle.
// Uploaded pages are served from app://localhost/ so storage, fetch and relative links work offline.
import UIKit
import WebKit

struct Config: Decodable {
  var startUrl: String?
  var hosts: [String]
  var externalLinks: Bool
  var zoom: Bool
  var fullscreen: Bool
  var back: Bool
  var refresh: Bool
  var awake: Bool
  var badge: Bool
  var theme: String
  var splashBackground: String
  var splashMs: Int
  var splashArt: Bool
  var splashFit: String
  var userAgent: String
  var version: String
  var code: Int

  static let shared: Config = {
    let url = Bundle.main.url(forResource: "instapped", withExtension: "json")!
    return try! JSONDecoder().decode(Config.self, from: Data(contentsOf: url))
  }()
}

extension UIColor {
  convenience init(hex: String) {
    let n = UInt32(hex.replacingOccurrences(of: "#", with: ""), radix: 16) ?? 0x080B14
    self.init(red: CGFloat(n >> 16 & 255) / 255, green: CGFloat(n >> 8 & 255) / 255, blue: CGFloat(n & 255) / 255, alpha: 1)
  }
  var isLight: Bool {
    var r: CGFloat = 0, g: CGFloat = 0, b: CGFloat = 0
    getRed(&r, green: &g, blue: &b, alpha: nil)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6
  }
}

/// Serves the files in the app's "www" folder.
final class LocalFiles: NSObject, WKURLSchemeHandler {
  static let types = [
    "html": "text/html", "htm": "text/html", "css": "text/css", "js": "text/javascript", "mjs": "text/javascript",
    "json": "application/json", "webmanifest": "application/manifest+json", "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg",
    "gif": "image/gif", "webp": "image/webp", "svg": "image/svg+xml", "ico": "image/x-icon", "woff": "font/woff", "woff2": "font/woff2",
    "ttf": "font/ttf", "otf": "font/otf", "mp3": "audio/mpeg", "m4a": "audio/mp4", "wav": "audio/wav", "ogg": "audio/ogg",
    "mp4": "video/mp4", "webm": "video/webm", "txt": "text/plain", "xml": "application/xml", "wasm": "application/wasm", "pdf": "application/pdf",
  ]
  let root = Bundle.main.resourceURL!.appendingPathComponent("www", isDirectory: true).standardizedFileURL

  func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
    guard let url = task.request.url else { return task.didFailWithError(URLError(.badURL)) }
    var path = url.path
    if path.isEmpty || path.hasSuffix("/") { path += "index.html" }
    let file = root.appendingPathComponent(path).standardizedFileURL
    guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
      let missing = HTTPURLResponse(url: url, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "text/plain"])!
      task.didReceive(missing); task.didReceive(Data("Not found".utf8)); task.didFinish()
      return
    }
    let type = Self.types[file.pathExtension.lowercased()] ?? "application/octet-stream"
    let isText = type.hasPrefix("text/") || type.contains("json") || type.contains("xml")
    var headers = ["Content-Type": isText ? type + "; charset=utf-8" : type, "Accept-Ranges": "bytes", "Cache-Control": "no-cache"]
    var body = data, status = 200
    // Audio and video ask for parts of a file.
    if let range = task.request.value(forHTTPHeaderField: "Range"), range.hasPrefix("bytes="), !data.isEmpty {
      let ends = range.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false)
      var from = Int(ends.first ?? "") ?? 0, to = ends.count > 1 ? Int(ends[1]) ?? data.count - 1 : data.count - 1
      if ends.first?.isEmpty == true, let tail = ends.count > 1 ? Int(ends[1]) : nil { from = max(0, data.count - tail); to = data.count - 1 }
      to = min(to, data.count - 1)
      if from >= 0, from <= to {
        body = data.subdata(in: from..<(to + 1)); status = 206
        headers["Content-Range"] = "bytes \(from)-\(to)/\(data.count)"
      }
    }
    headers["Content-Length"] = String(body.count)
    task.didReceive(HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)!)
    task.didReceive(body)
    task.didFinish()
  }
  func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class WebController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKDownloadDelegate {
  let config = Config.shared
  var web: WKWebView!
  var splash: UIView?
  let started = Date()
  var saved: URL?
  lazy var start: URL = URL(string: config.startUrl ?? "app://localhost/index.html")!

  override var prefersStatusBarHidden: Bool { config.fullscreen }
  override var prefersHomeIndicatorAutoHidden: Bool { config.fullscreen }
  override var preferredStatusBarStyle: UIStatusBarStyle { UIColor(hex: config.theme).isLight ? .darkContent : .lightContent }

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = UIColor(hex: config.theme)
    UIApplication.shared.isIdleTimerDisabled = config.awake

    let options = WKWebViewConfiguration()
    options.allowsInlineMediaPlayback = true
    options.mediaTypesRequiringUserActionForPlayback = []
    options.setURLSchemeHandler(LocalFiles(), forURLScheme: "app")
    if !config.userAgent.isEmpty { options.applicationNameForUserAgent = "Version/17.0 Mobile/15E148 Safari/604.1 " + config.userAgent }
    // The same small bridge Android apps get, for the parts iOS supports. Only the app's own pages can use it.
    let info = try! JSONSerialization.data(withJSONObject: ["packageName": Bundle.main.bundleIdentifier ?? "", "versionName": config.version, "versionCode": config.code, "platform": "ios"])
    let bridge = """
    (function(){var send=function(a,v){window.webkit.messageHandlers.instapped.postMessage({action:a,value:v})};
    window.CastelApp={appInfo:function(){return \(String(data: try! JSONEncoder().encode(String(decoding: info, as: UTF8.self)), encoding: .utf8)!)},
    isOnline:function(){return navigator.onLine},openExternal:function(u){send('open',String(u))},
    share:function(t,x,u){send('share',[t,x,u].filter(Boolean).join('\\n'))}};})();
    """
    options.userContentController.addUserScript(WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    if !config.zoom {
      let lock = "document.addEventListener('gesturestart',function(e){e.preventDefault()},{passive:false});"
      options.userContentController.addUserScript(WKUserScript(source: lock, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }
    options.userContentController.add(self, name: "instapped")

    web = WKWebView(frame: .zero, configuration: options)
    web.navigationDelegate = self
    web.uiDelegate = self
    web.allowsBackForwardNavigationGestures = config.back
    web.isOpaque = false
    web.backgroundColor = .clear
    web.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(web)
    let guide = view.safeAreaLayoutGuide
    NSLayoutConstraint.activate([
      web.topAnchor.constraint(equalTo: config.fullscreen ? view.topAnchor : guide.topAnchor),
      web.bottomAnchor.constraint(equalTo: view.bottomAnchor),
      web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
      web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
    ])
    if config.refresh {
      let control = UIRefreshControl()
      control.addTarget(self, action: #selector(pulled(_:)), for: .valueChanged)
      web.scrollView.refreshControl = control
    }
    if config.badge { addBadge() }
    addSplash()
    web.load(URLRequest(url: start))
  }

  @objc func pulled(_ control: UIRefreshControl) { web.reload(); DispatchQueue.main.asyncAfter(deadline: .now() + 0.8) { control.endRefreshing() } }

  func addBadge() {
    let label = UILabel()
    label.text = "  made with instApped  "
    label.font = .systemFont(ofSize: 10, weight: .semibold)
    label.textColor = .white
    label.backgroundColor = UIColor(hex: "#101A2E").withAlphaComponent(0.6)
    label.alpha = 0.55
    label.layer.cornerRadius = 9
    label.clipsToBounds = true
    label.isUserInteractionEnabled = false
    label.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(label)
    NSLayoutConstraint.activate([
      label.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 8),
      label.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor, constant: -6),
      label.heightAnchor.constraint(equalToConstant: 18),
    ])
  }

  func addSplash() {
    let cover = UIView(frame: view.bounds)
    cover.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    cover.backgroundColor = UIColor(hex: config.splashBackground)
    let image = UIImageView(image: UIImage(named: config.splashArt ? "splash" : "launch-icon"))
    image.translatesAutoresizingMaskIntoConstraints = false
    image.clipsToBounds = true
    cover.addSubview(image)
    if config.splashArt {
      image.contentMode = config.splashFit == "contain" ? .scaleAspectFit : .scaleAspectFill
      NSLayoutConstraint.activate([
        image.topAnchor.constraint(equalTo: cover.topAnchor), image.bottomAnchor.constraint(equalTo: cover.bottomAnchor),
        image.leadingAnchor.constraint(equalTo: cover.leadingAnchor), image.trailingAnchor.constraint(equalTo: cover.trailingAnchor),
      ])
    } else {
      image.layer.cornerRadius = 24
      NSLayoutConstraint.activate([
        image.centerXAnchor.constraint(equalTo: cover.centerXAnchor), image.centerYAnchor.constraint(equalTo: cover.centerYAnchor),
        image.widthAnchor.constraint(equalToConstant: 112), image.heightAnchor.constraint(equalToConstant: 112),
      ])
    }
    view.addSubview(cover)
    splash = cover
    // Never leave the splash up if a page is slow.
    DispatchQueue.main.asyncAfter(deadline: .now() + 8) { [weak self] in self?.hideSplash() }
  }

  func hideSplash() {
    guard let cover = splash else { return }
    splash = nil
    let wait = max(0, Double(config.splashMs) / 1000 - Date().timeIntervalSince(started))
    UIView.animate(withDuration: 0.25, delay: wait, options: [], animations: { cover.alpha = 0 }, completion: { _ in cover.removeFromSuperview() })
  }

  // MARK: pages and links
  func isOwn(_ url: URL) -> Bool {
    if url.scheme == "app" { return true }
    guard let host = url.host?.lowercased() else { return false }
    return ([start.host?.lowercased()].compactMap { $0 } + config.hosts).contains { host == $0 || host.hasSuffix("." + $0) }
  }

  func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
    guard let url = action.request.url, let scheme = url.scheme?.lowercased() else { return decisionHandler(.cancel) }
    if action.shouldPerformDownload { return decisionHandler(.download) }
    if ["about", "blob", "data"].contains(scheme) { return decisionHandler(.allow) }
    if !["http", "https", "app"].contains(scheme) {
      // tel:, mailto:, sms: and other apps' links
      if action.navigationType == .linkActivated { UIApplication.shared.open(url) }
      return decisionHandler(.cancel)
    }
    let main = action.targetFrame?.isMainFrame ?? true
    if main, action.navigationType == .linkActivated, config.externalLinks, !isOwn(url) {
      UIApplication.shared.open(url)
      return decisionHandler(.cancel)
    }
    decisionHandler(.allow)
  }

  func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
    decisionHandler(response.canShowMIMEType ? .allow : .download)
  }

  func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
    if let url = action.request.url {
      if config.externalLinks, !isOwn(url) { UIApplication.shared.open(url) } else { webView.load(action.request) }
    }
    return nil
  }

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { hideSplash() }
  func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { failed(error) }
  func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { failed(error) }
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.reload() }

  func failed(_ error: Error) {
    let code = (error as NSError).code
    if code == NSURLErrorCancelled || code == 102 { return } // replaced by another page, or became a download
    hideSplash()
    let page = """
    <!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:17px/1.5 -apple-system;margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;padding:24px;background:#f2f3f6;color:#101a2e}a{display:inline-block;margin-top:16px;padding:12px 22px;border-radius:12px;background:#101a2e;color:#fff;text-decoration:none;font-weight:600}</style>
    <h2>This page didn't open</h2><p>Check your internet connection, then try again.</p><p><a href="\(start.absoluteString)">Try again</a></p>
    """
    web.loadHTMLString(page, baseURL: start)
  }

  // MARK: alert(), confirm(), prompt()
  func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
    let box = UIAlertController(title: nil, message: message, preferredStyle: .alert)
    box.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
    present(box, animated: true)
  }
  func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
    let box = UIAlertController(title: nil, message: message, preferredStyle: .alert)
    box.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
    box.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
    present(box, animated: true)
  }
  func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
    let box = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
    box.addTextField { $0.text = defaultText }
    box.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(nil) })
    box.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(box.textFields?.first?.text ?? "") })
    present(box, animated: true)
  }

  // MARK: the page bridge
  func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
    guard message.frameInfo.isMainFrame, let page = message.frameInfo.request.url, isOwn(page),
          let body = message.body as? [String: Any], let action = body["action"] as? String, let value = body["value"] as? String else { return }
    if action == "open", let url = URL(string: value), ["https", "http", "mailto", "tel", "sms"].contains(url.scheme?.lowercased() ?? "") { UIApplication.shared.open(url) }
    if action == "share" { showShare([value]) }
  }
  func showShare(_ items: [Any]) {
    let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
    sheet.popoverPresentationController?.sourceView = view
    sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
    present(sheet, animated: true)
  }

  // MARK: downloads go to the share sheet, where people can save them to Files
  func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
  func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }
  func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
    let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
    try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    saved = folder.appendingPathComponent((suggestedFilename as NSString).lastPathComponent)
    completionHandler(saved)
  }
  func downloadDidFinish(_ download: WKDownload) { if let file = saved { showShare([file]) } }
}

@objc(SceneDelegate) final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?
  func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
    guard let scene = scene as? UIWindowScene else { return }
    let window = UIWindow(windowScene: scene)
    window.rootViewController = WebController()
    window.makeKeyAndVisible()
    self.window = window
  }
}

@main final class AppDelegate: UIResponder, UIApplicationDelegate {
  func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool { true }
}
