import AppKit
import Foundation
import CryptoKit

@MainActor
final class OrbitUpdater {
    static let shared = OrbitUpdater()
    private let endpoint = URL(string: "https://api.github.com/repos/Gabriel2069/Orbit/releases/latest")!
    private let preference = "orbitAutomaticUpdateChecks"
    private var busy = false
    private var timer: Timer?

    private struct Release: Decodable {
        let tag_name: String
        let draft: Bool
        let prerelease: Bool
        let assets: [Asset]
    }
    private struct Asset: Decodable {
        let name: String
        let browser_download_url: URL
        let digest: String?
        let size: Int
        let state: String?
    }
    private enum Failure: LocalizedError {
        case invalidRelease, missingPackage, missingChecksum, networkStatus(Int), badDownload, badSignature, notWritable, commandFailed
        var errorDescription: String? {
            switch self {
            case .invalidRelease: return "Não foi possível interpretar a versão publicada."
            case .missingPackage: return "O pacote ZIP ainda não está disponível ou não corresponde à versão. Tente novamente ou abra as releases do Orbit."
            case .missingChecksum: return "O código SHA-256 do pacote ainda não está disponível ou não confere. A instalação foi bloqueada por segurança."
            case .networkStatus(let code): return "O GitHub respondeu com HTTP \(code). Tente novamente."
            case .badDownload: return "A integridade do pacote não pôde ser confirmada."
            case .badSignature: return "O aplicativo recebido não passou na verificação de identidade e assinatura."
            case .notWritable: return "A pasta não permite atualização. Mova o app para Aplicativos do seu usuário."
            case .commandFailed: return "Não foi possível preparar a atualização."
            }
        }
    }

    var automatic: Bool { UserDefaults.standard.bool(forKey: preference) }
    func toggleAutomatic() { UserDefaults.standard.set(!automatic, forKey: preference) }

    func start() {
        UserDefaults.standard.register(defaults: [preference: true])
        guard timer == nil else { return }
        timer = Timer.scheduledTimer(withTimeInterval: 6 * 3600, repeats: true) { _ in
            Task { @MainActor in OrbitUpdater.shared.check(manual: false) }
        }
        timer?.tolerance = 600
        Task { @MainActor in
            try? await Task.sleep(nanoseconds: 8_000_000_000)
            check(manual: false)
        }
    }

    func check(manual: Bool) {
        guard !busy else {
            if manual { inform("Atualização em andamento", "O Orbit já está verificando ou preparando uma atualização.") }
            return
        }
        if !manual {
            guard UserDefaults.standard.bool(forKey: preference) else { return }
            let previous = UserDefaults.standard.double(forKey: "orbitLastUpdateCheck")
            guard Date().timeIntervalSince1970 - previous >= 86400 else { return }
        }
        busy = true
        Task {
            defer { busy = false }
            do {
                var request = URLRequest(url: endpoint, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
                request.setValue("application/vnd.github+json", forHTTPHeaderField: "Accept")
                request.setValue("2022-11-28", forHTTPHeaderField: "X-GitHub-Api-Version")
                request.setValue("no-cache", forHTTPHeaderField: "Cache-Control")
                let (data, response) = try await URLSession.shared.data(for: request)
                guard let http = response as? HTTPURLResponse else { throw Failure.invalidRelease }
                if http.statusCode == 404 {
                    if manual { inform("Nenhuma atualização publicada", "Ainda não há versão disponível no canal estável.") }
                    return
                }
                guard http.statusCode == 200 else { throw Failure.networkStatus(http.statusCode) }
                let release = try JSONDecoder().decode(Release.self, from: data)
                let current = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "0"
                let next = String(release.tag_name.dropFirst())
                guard !release.draft, !release.prerelease, release.tag_name.hasPrefix("v"),
                      next.range(of: #"^[0-9]+\.[0-9]+\.[0-9]+$"#, options: .regularExpression) != nil else {
                    throw Failure.invalidRelease
                }
                guard next.compare(current, options: .numeric) == .orderedDescending else {
                    UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: "orbitLastUpdateCheck")
                    if manual { inform("Orbit está atualizado", "Versão \(current).") }
                    return
                }
                let expected = "Orbit-\(next).zip"
                guard let asset = release.assets.first(where: { $0.name == expected }),
                      asset.browser_download_url.absoluteString == "https://github.com/Gabriel2069/Orbit/releases/download/v\(next)/\(expected)",
                      asset.state == nil || asset.state == "uploaded",
                      asset.size > 0, asset.size <= 150_000_000 else { throw Failure.missingPackage }
                let digest = try await verifiedDigest(for: asset, release: release, version: next)
                UserDefaults.standard.set(Date().timeIntervalSince1970, forKey: "orbitLastUpdateCheck")

                let alert = NSAlert()
                alert.messageText = "Orbit \(next) disponível"
                alert.informativeText = "Atualize sem reinstalar pelo DMG. Seus ajustes serão preservados. O aplicativo será reiniciado; dados web e preferências locais não serão apagados."
                alert.addButton(withTitle: "Atualizar e reiniciar")
                alert.addButton(withTitle: "Agora não")
                NSApp.activate(ignoringOtherApps: true)
                guard alert.runModal() == .alertFirstButtonReturn else { return }
                do {
                    try await install(asset, version: next, digest: digest)
                } catch {
                    inform("Não foi possível instalar", error.localizedDescription)
                }
            } catch {
                if manual { informUpdateFailure(error.localizedDescription) }
                else { NSLog("Orbit: update check failed: %@", error.localizedDescription) }
            }
        }
    }

    private func verifiedDigest(for asset: Asset, release: Release, version: String) async throws -> String {
        if let digest = asset.digest {
            guard let normalized = Self.sha256(digest) else { throw Failure.missingChecksum }
            return normalized
        }

        // Some release responses omit an individual asset digest. Use the manifest only
        // if its own digest is present in the authenticated GitHub API response.
        let name = "SHA256SUMS.txt"
        guard let manifest = release.assets.first(where: { $0.name == name }),
              manifest.browser_download_url.absoluteString == "https://github.com/Gabriel2069/Orbit/releases/download/v\(version)/\(name)",
              manifest.state == nil || manifest.state == "uploaded",
              manifest.size > 0, manifest.size <= 16_384,
              let manifestDigest = manifest.digest.flatMap({ Self.sha256($0) }) else { throw Failure.missingChecksum }
        let request = URLRequest(url: manifest.browser_download_url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse, http.statusCode == 200,
              data.count == manifest.size,
              SHA256.hash(data: data).map({ String(format: "%02x", $0) }).joined() == manifestDigest,
              let contents = String(data: data, encoding: .utf8) else { throw Failure.missingChecksum }
        let matches = contents.split(whereSeparator: \.isNewline).compactMap { line -> String? in
            let fields = line.split(whereSeparator: \.isWhitespace)
            guard fields.count == 2, String(fields[1]) == asset.name else { return nil }
            return Self.sha256("sha256:" + String(fields[0]))
        }
        guard matches.count == 1, let checksum = matches.first else { throw Failure.missingChecksum }
        return checksum
    }

    nonisolated private static func sha256(_ digest: String) -> String? {
        guard digest.range(of: #"^sha256:[0-9a-fA-F]{64}$"#, options: .regularExpression) != nil else { return nil }
        return String(digest.dropFirst(7)).lowercased()
    }

    private func install(_ asset: Asset, version: String, digest: String) async throws {
        let fm = FileManager.default
        let target = Bundle.main.bundleURL.standardizedFileURL
        let parent = target.deletingLastPathComponent()
        guard target.pathExtension == "app", Bundle.main.bundleIdentifier == "io.github.gabriel2069.Orbit",
              !target.path.hasPrefix("/Volumes/"), !target.path.contains("/AppTranslocation/"),
              fm.isWritableFile(atPath: parent.path), fm.isWritableFile(atPath: target.path),
              target.resolvingSymlinksInPath().path == target.path else { throw Failure.notWritable }
        let staging = parent.appendingPathComponent(".orbit-update-" + UUID().uuidString, isDirectory: true)
        try fm.createDirectory(at: staging, withIntermediateDirectories: false, attributes: [.posixPermissions: 0o700])
        var handedOff = false
        defer { if !handedOff { try? fm.removeItem(at: staging) } }
        let (temporary, response) = try await URLSession.shared.download(from: asset.browser_download_url)
        defer { try? fm.removeItem(at: temporary) }
        guard let http = response as? HTTPURLResponse, http.statusCode == 200,
              let length = try fm.attributesOfItem(atPath: temporary.path)[.size] as? NSNumber,
              length.intValue == asset.size else { throw Failure.badDownload }
        let package = staging.appendingPathComponent("update.zip")
        try fm.moveItem(at: temporary, to: package)
        let staged = staging.appendingPathComponent("Orbit.app")
        try await Task.detached(priority: .utility) {
            let handle = try FileHandle(forReadingFrom: package)
            defer { try? handle.close() }
            var hasher = SHA256()
            while let chunk = try handle.read(upToCount: 1024 * 1024), !chunk.isEmpty { hasher.update(data: chunk) }
            let actual = hasher.finalize().map { String(format: "%02x", $0) }.joined()
            guard actual == digest.lowercased() else { throw Failure.badDownload }
            try Self.run("/usr/bin/ditto", ["-x", "-k", package.path, staging.path])
            guard let candidate = Bundle(url: staged), candidate.bundleIdentifier == "io.github.gabriel2069.Orbit",
                  candidate.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String == version,
                  candidate.executableURL != nil else { throw Failure.badSignature }
            try Self.run("/usr/bin/codesign", ["--verify", "--deep", "--strict", staged.path])
        }.value
        guard let helper = Bundle.main.url(forResource: "orbit-update", withExtension: "sh") else { throw Failure.commandFailed }
        let localHelper = staging.appendingPathComponent("install.sh")
        try fm.copyItem(at: helper, to: localHelper)
        let process = Process()
        process.executableURL = URL(fileURLWithPath: "/bin/bash")
        process.arguments = [localHelper.path, String(ProcessInfo.processInfo.processIdentifier), target.path, staging.path]
        process.standardOutput = FileHandle.nullDevice
        process.standardError = FileHandle.nullDevice
        try process.run()
        handedOff = true
        NSApp.terminate(nil)
    }

    nonisolated private static func run(_ executable: String, _ arguments: [String]) throws {
        let process = Process()
        process.executableURL = URL(fileURLWithPath: executable)
        process.arguments = arguments
        process.standardOutput = FileHandle.nullDevice
        process.standardError = FileHandle.nullDevice
        try process.run()
        process.waitUntilExit()
        guard process.terminationStatus == 0 else { throw Failure.commandFailed }
    }

    private func informUpdateFailure(_ detail: String) {
        let alert = NSAlert()
        alert.messageText = "Não foi possível atualizar"
        alert.informativeText = detail
        alert.addButton(withTitle: "OK")
        alert.addButton(withTitle: "Abrir versões oficiais")
        NSApp.activate(ignoringOtherApps: true)
        if alert.runModal() == .alertSecondButtonReturn,
           let url = URL(string: "https://github.com/Gabriel2069/Orbit/releases/latest") {
            NSWorkspace.shared.open(url)
        }
    }

    private func inform(_ title: String, _ detail: String) {
        let alert = NSAlert()
        alert.messageText = title
        alert.informativeText = detail
        alert.addButton(withTitle: "OK")
        NSApp.activate(ignoringOtherApps: true)
        alert.runModal()
    }
}
