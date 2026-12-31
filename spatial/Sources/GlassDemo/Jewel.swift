import SwiftUIWeb

/// Small, independently sized pieces of dashboard artwork. No tile behind the glyph.
struct Jewel: View {
    let route: Route
    let size: Double
    var selected = false
    var body: some View {
        Canvas { context, bounds in
            var painter = JewelPainter(g: context, u: min(bounds.width, bounds.height) / 100,
                                       phase: 1, selected: selected)
            painter.paint(route)
            context = painter.g
        }
        .frame(width: size, height: size)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}
