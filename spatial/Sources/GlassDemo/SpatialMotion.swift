import SwiftUIWeb

/// Use perspective only while a panel is entering or leaving. At rest, the
/// vertical axis of the chart and the text are exactly face-on.
struct Hinge: Transition {
    let degrees: Double
    let horizontal: Bool
    func body(content: Content, phase: TransitionPhase) -> some View {
        content.opacity(phase.isIdentity ? 1 : 0)
            .rotation3DEffect(.degrees(phase.value * degrees),
                              axis: (x: horizontal ? 0 : 1, y: horizontal ? 1 : 0, z: 0),
                              anchor: .center, perspective: 0.86)
            .scaleEffect(phase.isIdentity ? 1 : 0.946)
    }
}

struct DepthPress: ButtonStyle {
    let animated: Bool
    func makeBody(configuration: Configuration) -> some View {
        let down = animated && configuration.isPressed
        return configuration.label
            .rotation3DEffect(.degrees(down ? 12 : 0), axis: (x: 1, y: -0.25, z: 0), anchor: .bottom, perspective: 0.91)
            .scaleEffect(down ? 0.932 : 1)
            .opacity(configuration.isPressed ? 0.79 : 1)
            .animation(animated ? .spring(duration: 0.29, bounce: 0.23) : nil, value: configuration.isPressed)
    }
}

// Play a transparent, single-pass export of the Swift drawing. This avoids
// scheduling a fresh dashboard layout for every frame of a tiny icon.
private extension Route {
    var clipName: String {
        switch self {
        case .inventory: return "inventory"
        case .deliveries: return "deliveries"
        case .sales: return "sales"
        case .purchases: return "purchases"
        case .orders: return "orders"
        case .home: return "home"
        case .activity: return "activity"
        case .reports: return "reports"
        case .settings: return "settings"
        case .vendors: return "vendors"
        case .clients: return "clients"
        case .studio: return "studio"
        case .more: return "more"
        default: return ""
        }
    }
}

extension DashboardView {
    var depthMoves: Bool { useDepth && !quietMotion }
    func hinge(_ degrees: Double, horizontal: Bool = false) -> AnyTransition {
        if quietMotion { return .identity }
        if !useDepth { return .opacity }
        return AnyTransition(Hinge(degrees: degrees, horizontal: horizontal))
    }
    func displayRoute(_ section: Department) -> Route {
        switch section {
        case .sales: return .sales
        case .stock: return .inventory
        case .deliveries: return .deliveries
        }
    }
    @ViewBuilder
    func iconArtwork(_ target: Route, size: Double, active: Bool, metric: Bool) -> some View {
        let beat = metric ? metricBeat : navigationBeat
        if depthMoves && active && beat > 0 && (metric || route == target) && !target.clipName.isEmpty {
            Image("Icons/" + target.clipName + (metric ? ".png?metric=" : ".png?nav=") + String(beat))
                .resizable().scaledToFit().frame(width:size,height:size)
                .allowsHitTesting(false).accessibilityHidden(true)
                .id(beat).transition(.identity)
        } else {
            Jewel(route:target,size:size,selected:active)
        }
    }
    @ViewBuilder
    func titleJewel(_ target: Route, size: Double, metric: Bool) -> some View {
        if depthMoves {
            Button {
                if metric { metricBeat += 1 } else { navigationBeat += 1 }
            } label: {
                HStack(spacing:0) {
                    iconArtwork(target, size:size, active:true, metric:metric)
                }.frame(width:max(size,44),height:max(size,44))
            }
            .buttonStyle(.plain)
            .help("Repetir animación de " + target.title)
            .accessibilityLabel("Repetir animación de " + target.title)
        } else {
            HStack(spacing:0) {
                Jewel(route:target,size:size,selected:true)
            }.frame(width:max(size,44),height:max(size,44))
        }
    }
    @ViewBuilder
    func emblem(_ target: Route, size: Double, active: Bool, metric: Bool = false) -> some View {
        if useDepth {
            iconArtwork(target,size:size,active:active,metric:metric)
                .rotation3DEffect(.degrees(active && depthMoves ? -12 : 0), axis: (x: 0, y: 1, z: 0), anchor: .center, perspective: 0.9)
                .scaleEffect(active ? 1.09 : 1).opacity(active ? 1 : 0.90)
                .animation(quietMotion ? nil : .spring(duration: 0.38, bounce: 0.18),value: active)
        } else {
            Image(systemName: target.icon).font(.system(size: size * 0.7))
                .foregroundStyle(active ? ice : ink).frame(width: size, height: size)
        }
    }
}
