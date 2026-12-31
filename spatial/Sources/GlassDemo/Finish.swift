import SwiftUIWeb

// Keep the content stable and legible. Only navigation and controls float above it.
extension View {
    func surface(_ radius: Double, _ dark: Bool) -> some View {
        self.background(dark ? Color(red: 0.055, green: 0.112, blue: 0.192) : .white,
                        in: RoundedRectangle(cornerRadius: radius))
            .padding(1)
            .background((dark ? Color.white : Color.black).opacity(dark ? 0.075 : 0.045),
                        in: RoundedRectangle(cornerRadius: radius + 1))
            .shadow(color: Color.black.opacity(dark ? 0.09 : 0.04), radius: 15, x: 0, y: 5)
    }
}

struct TouchFeedback: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .opacity(configuration.isPressed ? 0.83 : 1)
            .animation(.spring(duration: 0.22, bounce: 0.08), value: configuration.isPressed)
    }
}

extension DashboardView {
    var quietMotion: Bool { reducedBySystem || preferLessMotion }
    var sheet: Color { dark ? Color(red: 0.055, green: 0.112, blue: 0.192) : .white }
    var hairline: Color { ink.opacity(dark ? 0.105 : 0.09) }
    func shortcutRow(_ width: Double) -> some View {
        HStack(spacing: 10) {
            alertButton(.orders, -1, ice, width)
            alertButton(.priorities, store.priorities, amber, width)
        }
    }
    private func alertButton(_ target: Route, _ count: Int, _ tint: Color, _ width: Double) -> some View {
        let label = target.title
        return Button { go(target) } label: {
            HStack(spacing: width < 370 || useDepth ? 5 : 8) {
                if width >= 335 {
                    if useDepth { Jewel(route:target, size: width < 370 ? 23 : 26) }
                    else {
                        Image(systemName: target == .orders ? "bag" : "list.bullet")
                            .font(.system(size: 16, weight: .medium)).foregroundStyle(tint)
                    }
                }
                Text(label).font(.system(size: width < 370 ? 13 : 14, weight: .semibold))
                    .lineLimit(1).foregroundStyle(ink)
                if count >= 0 {
                    Text(String(count)).font(.system(size: 13, weight: .bold)).monospacedDigit()
                        .foregroundStyle(tint).frame(minWidth: 24, minHeight: 24)
                        .background(tint.opacity(0.13), in: Capsule())
                }
            }.padding(.horizontal, width < 370 ? 6 : (useDepth ? 8 : 12))
                .frame(maxWidth: .infinity).frame(height: 46).frost(23, dark)
        }.buttonStyle(DepthPress(animated:depthMoves)).frame(maxWidth: .infinity)
            .accessibilityLabel(count < 0 ? label : label + " · " + String(count))
    }
    func heading(_ w: Double) -> some View {
        let large = w >= 765
        return HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 3) {
                Text("Resumen").tracking(large ? -1.4 : -0.9)
                    .font(.system(size: large ? 38 : (w < 330 ? 28 : 32), weight: .bold))
                Text(w < 460 ? store.shortDate : store.date)
                    .font(.system(size: w < 460 ? 13 : 15, weight: .medium)).foregroundStyle(muted)
            }
            Spacer()
            if large { shortcutRow(w).frame(width: 345) }
            Button { go(.newSale) } label: {
                HStack(spacing: 6) {
                    Image(systemName: "plus").font(.system(size: 18, weight: .semibold))
                    Text("Nueva venta").font(.system(size: w < 340 ? 14 : 15, weight: .semibold)).lineLimit(1)
                }
                .frame(width: w < 340 ? 126 : 150, height: 46)
                .foregroundStyle(dark ? Color(red: 0.01, green: 0.10, blue: 0.18) : .white)
                .background(LinearGradient(colors: [dark ? Color(red:0.63,green:0.97,blue:1) : ice, dark ? Color(red:0.22,green:0.81,blue:1) : Color(red:0.05,green:0.24,blue:0.54)],startPoint:.topLeading,endPoint:.bottomTrailing), in: Capsule())
                .shadow(color: ice.opacity(dark ? 0.16 : 0.1), radius: 13, x: 0, y: 4)
            }.buttonStyle(DepthPress(animated:depthMoves)).accessibilityLabel("Nueva venta")
        }.padding(.horizontal, 3).padding(.bottom, 2)
    }
}
