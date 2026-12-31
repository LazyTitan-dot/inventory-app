#if canImport(SwiftUIWeb)
import SwiftUIWeb
#elseif canImport(Darwin)
import Darwin
#else
import Glibc
#endif

/// All angles are clockwise from 12 o'clock. Geometry is shared by the painter
/// and the pointer so a hover never changes the target under the cursor.
struct StockGeometry {
    struct Sector {
        let index: Int
        let start, end: Double
    }
    let diameter: Double
    let depth: Bool
    let sectors: [Sector]
    let total: Int
    static let tilt = 0.93
    static let face = -3.0

    init(counts: [Int], diameter: Double, depth: Bool) {
        self.diameter = diameter
        self.depth = depth
        let visible = counts.indices.filter { counts[$0] > 0 }
        let sum = visible.reduce(0) { $0 + counts[$1] }
        total = sum
        var parts: [Sector] = []
        if sum > 0 {
            let step = 360 / Double(sum)
            let gap = visible.count == 1 ? 0 : (depth ? 3 : min(3.4, step * 0.24))
            let unit = depth ? (360 - gap * Double(visible.count)) / Double(sum) : step
            var cursor = gap / 2
            for i in visible {
                let end = cursor + unit * Double(counts[i]) - (depth ? 0 : gap)
                parts.append(Sector(index: i, start: cursor, end: end))
                cursor = end + gap
            }
        }
        sectors = parts
    }

    func hit(x: Double, y: Double, touch: Bool) -> Int? {
        guard diameter > 0, !sectors.isEmpty else { return nil }
        let dx = 100 * (x / diameter - 0.5)
        let localY = 100 * (y / diameter - 0.5)
        let dy = depth ? localY / Self.tilt - Self.face : localY
        let r = (dx * dx + dy * dy).squareRoot()
        // Include the near wall of the glass ring. Give taps a larger target
        // while keeping the center available for clearing the selection.
        let wall = depth ? max(0, min(6, 6 * dy / max(r, 1))) : 0
        let extra = touch ? min(8, 700 / diameter) : 0
        guard r >= 33 - extra, r <= (depth ? 49.7 : 51) + wall + extra else { return nil }
        let angle = atan2(dx, -dy) * 180 / Double.pi
        let bearing = angle < 0 ? angle + 360 : angle
        // Assign each narrow separator to its closest neighbor.
        for n in 1..<sectors.count {
            if bearing < (sectors[n-1].end + sectors[n].start) / 2 { return sectors[n-1].index }
        }
        return sectors.last?.index
    }
}

/// Mouse hover temporarily previews another item without discarding a tap.
/// After unpinning, wait for the pointer to leave that item before previewing it again.
struct ChartFocus: Equatable {
    var hovered: Int?
    var pinned: Int?
    var suppressed: Int?
    var active: Int? { hovered == suppressed ? pinned : (hovered ?? pinned) }

    mutating func hover(_ index: Int?) {
        if index != hovered { suppressed = nil }
        hovered = index
    }

    mutating func select(_ index: Int?) {
        pinned = pinned == index ? nil : index
        suppressed = pinned == nil ? hovered : nil
        if hovered != index { hover(nil) }
    }
}
