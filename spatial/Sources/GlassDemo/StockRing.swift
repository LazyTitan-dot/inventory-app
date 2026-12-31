import SwiftUIWeb

/// A shallow glass annulus. The center is left empty for a native text overlay.
struct StockRing: View, Animatable {
    let geometry: StockGeometry
    let colors: [Color]
    let dark: Bool
    var available: Double
    var low: Double
    var soldOut: Double
    nonisolated var animatableData: AnimatablePair<Double, AnimatablePair<Double, Double>> {
        get { .init(available, .init(low, soldOut)) }
        set {
            available = newValue.first
            low = newValue.second.first
            soldOut = newValue.second.second
        }
    }

    var body: some View {
        Canvas { context, size in
            let scale = min(size.width, size.height) / 100
            if scale > 0 {
                context.translateBy(x: size.width / 2, y: size.height / 2)
                context.scaleBy(x: scale, y: scale * (geometry.depth ? StockGeometry.tilt : 1))
                draw(in: &context)
            }
        }
        .frame(width: geometry.diameter, height: geometry.diameter)
        .allowsHitTesting(false)
    }

    private func arc(_ r: Double, _ y: Double, _ start: Double, _ end: Double) -> Path {
        if end - start >= 359.99999 {
            return Path(ellipseIn: CGRect(x: -r, y: y - r, width: 2 * r, height: 2 * r))
        }
        var path = Path()
        path.addArc(center: CGPoint(x: 0, y: y), radius: r,
                    startAngle: .degrees(start), endAngle: .degrees(end), clockwise: false)
        return path
    }

    private func draw(in g: inout GraphicsContext) {
        let amounts = [available, low, soldOut]
        let emphasis = min(1, amounts.reduce(0, +))
        let neutral: Color = dark ? .white : .black
        let radius = 41.75
        let thickness = 11.5
        if geometry.total == 0 {
            g.stroke(arc(radius, 0, 0, 360), with: .color(neutral.opacity(0.09)), lineWidth: thickness)
            return
        }
        if !geometry.depth {
            let scale = 100 / geometry.diameter
            let width = (geometry.diameter < 120 ? 10.0 : 14.0) * scale
            for part in geometry.sectors {
                let level = amounts[part.index]
                let opacity = 1 - 0.63 * (emphasis - level)
                let band = arc(50 - (width + 3 * scale) / 2 - level, 0, part.start - 90, part.end - 90)
                g.stroke(band, with: .color(colors[part.index].opacity(opacity)), lineWidth: width + 3.5 * level)
            }
            return
        }
        let top = StockGeometry.face
        let shadow = arc(radius, 4.15, 0, 360)
        g.stroke(shadow, with: .color(.black.opacity(dark ? 0.16 : 0.045)), lineWidth: 14.3)
        g.stroke(shadow, with: .color(.black.opacity(dark ? 0.21 : 0.075)), lineWidth: 12.4)

        let side = GraphicsContext.Shading.linearGradient(
            Gradient(colors: [.black.opacity(0.55), .black.opacity(0.24), .black.opacity(0.48),
                              .black.opacity(0.32), .black.opacity(0.58)]),
            startPoint: CGPoint(x: -48, y: 0), endPoint: CGPoint(x: 48, y: 0))
        let sheen = GraphicsContext.Shading.linearGradient(
            Gradient(colors: [.white.opacity(0.48), .white.opacity(0.12), .white.opacity(0.01),
                              .white.opacity(0.22), .white.opacity(0.02)]),
            startPoint: CGPoint(x: -29, y: -43), endPoint: CGPoint(x: 29, y: 37))
        let bevel = GraphicsContext.Shading.radialGradient(
            Gradient(colors: [.black.opacity(0.20), .black.opacity(0.025), .white.opacity(0.02),
                              .white.opacity(0.23), .white.opacity(0.02)]),
            center: CGPoint(x: 0, y: top), startRadius: 36, endRadius: 47.5)

        // Draw all walls before any upper face so adjacent bevels don't overpaint.
        for layer in 0..<3 {
            for part in geometry.sectors {
                let level = amounts[part.index]
                let dim = max(0, emphasis - level)
                let start = part.start - 90
                let end = part.end - 90
                let width = thickness + 3.6 * level
                let y = top + Double(2 - layer) * 3 - Double(layer) * level * 0.65
                let color = colors[part.index]
                let band = arc(radius, y, start, end)
                g.stroke(band, with: .color(color), lineWidth: width)
                if layer < 2 {
                    g.stroke(band, with: side, lineWidth: width)
                } else {
                    g.stroke(band, with: bevel, lineWidth: width)
                    g.stroke(band, with: sheen, lineWidth: width)
                    let edge = Color.white.opacity(0.52 + level * 0.38)
                    g.stroke(arc(47.05 + level * 1.8, y, start, end), with: .color(edge), lineWidth: 0.65 + level * 0.45)
                    g.stroke(arc(36.4 - level * 1.8, y, start, end), with: .color(.white.opacity(0.32 + level * 0.36)), lineWidth: 0.55)
                }
                if dim > 0 {
                    let shade = dark ? Color(red: 0.024, green: 0.071, blue: 0.14) : Color.white
                    g.stroke(band, with: .color(shade.opacity(dim * 0.62)), lineWidth: width + 0.3)
                }
            }
        }
    }
}
