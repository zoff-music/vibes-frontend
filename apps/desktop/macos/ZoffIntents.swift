import AppIntents
import Foundation

private struct LauncherError: LocalizedError {
    let message: String
    var errorDescription: String? { message }
}

private struct Reply: Decodable, Sendable {
    let error: String?
    let message: String?
    let room: String?
    let items: [SearchResult]?
}

private struct SearchResult: Decodable, Sendable {
    let id: String
    let title: String
    let publisher: String
    let source: String
    let duration: String
    let warning: String?
}

// Invoke the bundled client directly, with no shell or dependency on where
// Zoff.app was installed. Drain stdout before waiting for the process to exit.
private func request(_ arguments: [String]) async throws -> Reply {
    try Task.checkCancellation()
    let data = try await Task.detached {
        guard let binary = Bundle.main.executableURL else {
            throw LauncherError(message: "Open Zoff and join a room first.")
        }
        let client = Process()
        let output = Pipe()
        client.executableURL = binary
        client.arguments = ["--launcher"] + arguments
        client.standardOutput = output
        try client.run()
        let data = output.fileHandleForReading.readDataToEndOfFile()
        client.waitUntilExit()
        return data
    }.value
    try Task.checkCancellation()
    let reply = try JSONDecoder().decode(Reply.self, from: data)
    if let error = reply.error { throw LauncherError(message: error) }
    return reply
}

private func feedback(_ arguments: [String]) async throws -> IntentDialog {
    guard let message = try await request(arguments).message else {
        throw LauncherError(message: "Check the queue in Zoff.")
    }
    return "\(message)"
}

struct ZoffItem: AppEntity {
    static let typeDisplayRepresentation = TypeDisplayRepresentation(name: "Song or Video")
    static let defaultQuery = ZoffItemQuery()

    let id: String
    let title: String
    let subtitle: String

    var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(title: "\(title)", subtitle: "\(subtitle)")
    }
}

// Spotlight can create a separate query instance for every keystroke without
// cancelling the previous tasks. Debounce across those instances before
// starting a CLI process or spending the room's provider search allowance.
private actor SpotlightInput {
    static let shared = SpotlightInput()
    private var generation = 0

    func settled(_ text: String) async -> Bool {
        guard !Task.isCancelled else { return false }
        generation &+= 1
        let current = generation
        // Clearing the field also supersedes a previously valid query.
        guard text.count >= 3 else { return false }
        try? await Task.sleep(nanoseconds: 450_000_000)
        return !Task.isCancelled && generation == current
    }
}

struct ZoffItemQuery: EntityStringQuery {
    private func results(_ arguments: [String]) async throws -> [ZoffItem] {
        let reply = try await request(arguments)
        return (reply.items ?? []).map { item in
            let source = item.source == "soundcloud" ? "SoundCloud" : "YouTube"
            let detail = [source, item.publisher, item.duration, reply.room, item.warning]
                .compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: " · ")
            return ZoffItem(id: item.id, title: item.title, subtitle: detail)
        }
    }

    func entities(matching string: String) async throws -> [ZoffItem] {
        var query = string.trimmingCharacters(in: .whitespacesAndNewlines)
        let soundCloud = query.lowercased().hasPrefix("sc:")
        if soundCloud { query = String(query.dropFirst(3)).trimmingCharacters(in: .whitespaces) }
        guard await SpotlightInput.shared.settled(query) else { return [] }
        return try await results(soundCloud ? ["search", query, "soundcloud"] : ["search", query])
    }

    func entities(for identifiers: [String]) async throws -> [ZoffItem] {
        var matches: [ZoffItem] = []
        for id in identifiers {
            matches += try await results(["item", id])
        }
        return matches
    }
}

struct SearchAndAddInZoff: AppIntent {
    static let title: LocalizedStringResource = "Search and Add to Zoff"
    static let description = IntentDescription(
        "Find a song or video and queue it in your active room. Start with sc: to search SoundCloud in a Music room."
    )
    @Parameter(title: "Song or Video") var item: ZoffItem
    static var parameterSummary: some ParameterSummary { Summary("Search Zoff and add \(\.$item)") }

    func perform() async throws -> some IntentResult & ProvidesDialog {
        .result(dialog: try await feedback(["add", item.id]))
    }
}

struct AddLinkToZoff: AppIntent {
    static let title: LocalizedStringResource = "Add Link to Zoff"
    static let description = IntentDescription("Queue a YouTube video or SoundCloud track in your active Zoff room.")
    @Parameter(title: "Link") var link: URL
    static var parameterSummary: some ParameterSummary { Summary("Add link \(\.$link) to Zoff") }

    func perform() async throws -> some IntentResult & ProvidesDialog {
        .result(dialog: try await feedback(["add", link.absoluteString]))
    }
}

struct SkipInZoff: AppIntent {
    static let title: LocalizedStringResource = "Skip in Zoff"
    static let description = IntentDescription("Skip the current song or video, or vote to skip if the room uses voting.")
    static var parameterSummary: some ParameterSummary { Summary("Skip in Zoff") }

    func perform() async throws -> some IntentResult & ProvidesDialog {
        .result(dialog: try await feedback(["skip"]))
    }
}
