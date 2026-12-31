import SwiftUIWeb

/// Keep transient chart interactions local to this card.
struct StockBreakdown: View {
    let counts: [Int]
    let colors: [Color]
    let width: Double
    let dark, depth, still: Bool
    let ink, muted: Color
    let open: (Route) -> Void
    @State private var focus = ChartFocus()

    private let names = ["Disponibles", "Bajo stock", "Agotadas"]
    private let routes: [Route] = [.stockOK, .stockLow, .stockOut]
    private var diameter: Double { min(146, width * 0.34) }
    private var transition: Animation? { still ? nil : .easeOut(duration: 0.16) }

    private func update(_ next: ChartFocus) {
        guard next != focus else { return }
        withAnimation(next.active == focus.active ? nil : transition) { focus = next }
    }
    private func preview(_ i: Int?) {
        guard focus.hovered != i else { return }
        var next = focus
        next.hover(i)
        update(next)
    }
    private func select(_ i: Int?) {
        var next = focus
        next.select(i)
        update(next)
    }

    var body: some View {
        let chart = StockGeometry(counts: counts, diameter: diameter, depth: depth)
        return HStack(spacing: width < 330 ? 10 : 24) {
            ring(chart)
            VStack(spacing: 0) {
                row(0)
                rule
                row(1)
                rule
                row(2)
            }.frame(maxWidth: .infinity)
        }
    }

    private var rule: some View {
        Rectangle().fill(ink.opacity(dark ? 0.095 : 0.105)).frame(height: 1)
    }

    private func ring(_ chart: StockGeometry) -> some View {
        let active = focus.active
        let number = active.map { counts[$0] } ?? chart.total
        let name = active.map { names[$0] } ?? "variantes"
        let pct = (100 * number + chart.total / 2) / max(1, chart.total)
        let caption = active == nil ? name : String(pct) + "%"
        let tint = active.map { colors[$0] } ?? ink
        let selected = active.flatMap { counts[$0] > 0 ? $0 : nil }
        return ZStack {
            StockRing(geometry: chart, colors: colors, dark: dark,
                      available: selected == 0 ? 1 : 0, low: selected == 1 ? 1 : 0, soldOut: selected == 2 ? 1 : 0)
            VStack(spacing: 1) {
                Text(String(number)).monospacedDigit()
                    .font(.system(size: diameter < 120 ? 24 : 30, weight: .bold)).foregroundStyle(tint)
                Text(caption).font(.system(size: diameter < 115 ? 11 : 12, weight: .medium))
                    .foregroundStyle(active == nil ? muted : ink).lineLimit(1)
            }.offset(y: depth ? -3 : 0).allowsHitTesting(false)
        }
        .frame(width: diameter, height: diameter)
        .contentShape(Rectangle())
        .onContinuousHover { phase in
            switch phase {
            case .active(let p): preview(chart.hit(x: p.x, y: p.y, touch: false))
            case .ended: preview(nil)
            }
        }
        .gesture(SpatialTapGesture().onEnded { tap in
            select(chart.hit(x: tap.location.x, y: tap.location.y, touch: true))
        })
        .accessibilityIdentifier("stock.ring")
        .accessibilityLabel("Existencias, " + String(number) + " " + name)
    }

    private func row(_ i: Int) -> some View {
        let current = focus.active == i
        let pinned = focus.pinned == i
        let tint = colors[i]
        let compact = width < 370
        let title = names[i]
        return HStack(spacing: 0) {
            Button { select(i) } label: {
                HStack(spacing: compact ? 5 : 7) {
                    Circle().fill(tint).frame(width: 9, height: 9)
                        .scaleEffect(current ? 1.16 : 1)
                        .overlay(Circle().fill(ink).frame(width: 4, height: 4).opacity(pinned ? 1 : 0))
                    Text(title).font(.system(size: width < 310 ? 13 : 14, weight: .medium))
                        .foregroundStyle(current ? tint : ink).lineLimit(1).minimumScaleFactor(0.85)
                    Spacer(minLength: 0)
                    Text(String(counts[i])).monospacedDigit()
                        .font(.system(size: 16, weight: .semibold)).foregroundStyle(current ? tint : ink)
                }
                .padding(.leading, compact ? 6 : 8)
                .frame(maxWidth: .infinity).frame(height: 48).contentShape(Rectangle())
            }.buttonStyle(.plain).hoverEffectDisabled()
                .accessibilityLabel((pinned ? "Quitar selección de " : "Resaltar ") + title + ", " + String(counts[i]))
                .accessibilityIdentifier("stock.select." + String(i))
            Button { open(routes[i]) } label: {
                Image(systemName: "chevron.right").font(.system(size: 12))
                    .foregroundStyle(current ? tint : muted)
                    .frame(width: width < 330 ? 33 : 44, height: 48).contentShape(Rectangle())
            }.buttonStyle(.plain).hoverEffectDisabled()
                .accessibilityLabel("Ver inventario, " + title)
                .accessibilityIdentifier("stock.open." + String(i))
        }
        .frame(maxWidth: .infinity).frame(height: 48)
        .background(tint.opacity(current ? (dark ? 0.135 : 0.10) : 0), in: RoundedRectangle(cornerRadius: 13))
        .onContinuousHover { phase in
            switch phase {
            case .active: preview(i)
            case .ended: if focus.hovered == i { preview(nil) }
            }
        }
    }
}
