import SwiftUIWeb

extension DashboardView {
    private var primaryRoutes: [Route] { [.home, .inventory, .sales, .purchases, .deliveries, .orders] }
    private var otherRoutes: [Route] { [.clients, .vendors, .reports, .activity, .settings] }
    var modules: [Route] { primaryRoutes + [.studio] + otherRoutes }
    private func logo(_ w: Double) -> some View {
        Button { jump(.home) } label: {
            Image("BrandLogo.png").resizable().scaledToFit()
                .frame(width: w, height: w/3)
                .background(Color(red: 0.02, green: 0.07, blue: 0.15).opacity(dark ? 0 : 1), in: RoundedRectangle(cornerRadius: 13))
        }.buttonStyle(.plain).accessibilityLabel("S-Mart Living · Inicio")
    }
    private func visibleModules(_ fit: SidebarFit) -> [Route] {
        if fit.full { return modules }
        if fit.capacity == 8 { return primaryRoutes + [.more, .settings] }
        return [.home, .inventory, .sales, .more, .settings]
    }

    func sidebar(height: Double) -> some View {
        menuColumn(height, icons: false)
    }
    func iconSidebar(height: Double) -> some View {
        menuColumn(height, icons: true)
    }
    private func menuColumn(_ height: Double, icons: Bool) -> some View {
        let fit = SidebarFit(height, icons: icons, total: modules.count)
        let items = visibleModules(fit)
        return VStack(spacing: 0) {
            if fit.logoWidth > 0 {
                if icons {
                    Button { jump(.home) } label: {
                        Image("BrandSymbol.png").resizable().scaledToFit()
                            .frame(width: fit.logoWidth, height: fit.logoWidth)
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                    }.buttonStyle(.plain).accessibilityLabel("S-Mart Living · Inicio").help("Inicio").padding(.bottom,9)
                } else { logo(fit.logoWidth).padding(.bottom,9) }
            }
            ForEach(0..<items.count) { i in
                if fit.grouped && (i == 0 || i == 7) {
                    Text(i == 0 ? "NEGOCIO" : "GESTIÓN").font(.system(size: 12, weight: .bold)).foregroundStyle(muted)
                        .padding(.leading,12).frame(width: 198,height: 26,alignment:.leading)
                }
                if icons { iconLink(items[i], fit).frame(height: fit.step) }
                else { sideItem(items[i], fit).frame(height: fit.step) }
            }
            if fit.footer {
                HStack(spacing: 12) {
                    Text("SM").font(.system(size: 13, weight: .bold))
                        .frame(width: 37, height: 37).background(ice.opacity(0.15), in: Circle()).foregroundStyle(ice)
                    VStack(alignment: .leading, spacing: 3) {
                        Text("S-Mart Living").font(.system(size: 14, weight: .bold))
                        Text("SwiftUIWeb").font(.system(size: 12)).foregroundStyle(muted)
                    }
                    Spacer()
                }.padding(.horizontal,8).frame(width: 198,height: 63)
            }
        }
        .padding(.vertical,fit.padding).padding(.horizontal,icons ? 7 : 12)
        .frost(icons ? 29 : 27,dark)
    }
    private func isCurrent(_ target: Route, _ fit: SidebarFit) -> Bool {
        route == target || (target == .more && !visibleModules(fit).contains(route))
    }
    private func iconLink(_ target: Route,_ fit: SidebarFit) -> some View {
        let active = isCurrent(target, fit)
        let name = target.title
        return Button { jump(target) } label: {
            HStack(spacing: 0) {
                Capsule().fill(ice.opacity(active ? 1 : 0)).frame(width: 3, height: 16)
                Spacer()
                emblem(target, size: min(28, fit.row - 12), active: active)
                Spacer()
                Color.clear.frame(width: 3, height: 16)
            }
            .frame(width: 48, height: fit.row)
            .background(ice.opacity(active ? 0.18 : 0), in: RoundedRectangle(cornerRadius: 15))
        }.buttonStyle(DepthPress(animated: depthMoves)).accessibilityLabel(name).help(name)
    }
    private var sidebarButton: some View {
        let title = sidebarCollapsed ? "Expandir navegación" : "Contraer navegación"
        return Button {
            withAnimation(motion) { sidebarCollapsed.toggle() }
        } label: {
            ZStack {
                Image(systemName: "sidebar.left").font(.system(size: 21))
                Image(systemName: sidebarCollapsed ? "chevron.right" : "chevron.left")
                    .font(.system(size: 8, weight: .bold)).offset(x: 3)
            }
            .foregroundStyle(ice).frame(width: 44, height: 44).frost(22,dark)
        }.buttonStyle(.plain).accessibilityLabel(title).help(title)
    }
    private func sideItem(_ target: Route, _ fit: SidebarFit) -> some View {
        let active = isCurrent(target, fit)
        return Button { jump(target) } label: {
            HStack(spacing: 8) {
                emblem(target, size: min(27, fit.row - 6), active: active)
                Text(target.title).font(.system(size: 15, weight: active ? .semibold : .medium)).lineLimit(1)
                    .frame(width:146,alignment:.leading)
            }.foregroundStyle(active ? ice : ink)
            .padding(.horizontal, 9).frame(width: 199, height: fit.row)
            .background(ice.opacity(active ? 0.16 : 0), in: RoundedRectangle(cornerRadius: 16))
        }.buttonStyle(DepthPress(animated: depthMoves)).accessibilityLabel(target.title)
    }
    var bottomBar: some View {
        HStack(spacing: 0) {
            navIcon(.home,"Inicio")
            navIcon(.inventory,"Inventario")
            navIcon(.sales,"Ventas")
            navIcon(.more,"Más")
        }
        .background(alignment: .center) {
            Capsule().fill(ice.opacity(dark ? 0.16 : 0.12))
                .matchedGeometryEffect(id: activeNavigation, in: navigationTab, isSource: false)
        }
        .padding(5).frost(32,dark)
    }
    private var activeNavigation: Route {
        if route == .home || route == .inventory || route == .sales { return route }
        return .more
    }
    private func navIcon(_ target: Route, _ title: String) -> some View {
        let selected = target == route || (target == .more && route != .home && route != .inventory && route != .sales)
        return Button { jump(target) } label: {
            VStack(spacing: 3) {
                emblem(target, size: 25, active: selected)
                Text(title).font(.system(size: 12, weight: .semibold))
            }.frame(maxWidth: .infinity).frame(height: 51)
             .foregroundStyle(selected ? ice : muted)

        }.buttonStyle(DepthPress(animated: depthMoves)).frame(maxWidth: .infinity).accessibilityLabel(title)
            .matchedGeometryEffect(id: target, in: navigationTab)
    }
    private func tool(_ icon: String, _ name: String, _ task: @escaping @MainActor @Sendable () -> Void) -> some View {
        Button(action: task) {
            Image(systemName: icon).font(.system(size: 18)).foregroundStyle(ink)
                .frame(width: 44, height: 44).frost(22,dark)
        }.buttonStyle(TouchFeedback()).accessibilityLabel(name).help(name)
    }
    private var classicLink: some View {
        Button { openItem(0) } label: {
            Text("Clásico").font(.system(size: 13,weight: .semibold)).foregroundStyle(ice)
                .frame(width: 62, height: 44).frost(22,dark)
        }.buttonStyle(TouchFeedback()).accessibilityLabel("Volver al resumen clásico")
    }
    func toolbar(_ wide: Bool, width: Double, landscape: Bool) -> some View {
        HStack(spacing: width < 370 ? 5 : 9) {
            if wide {
                sidebarButton
                if route == .home {
                    classicLink
                } else {
                if width > 790 || route.title.count < 14 {
                    Text("Mi negocio").font(.system(size: 14)).foregroundStyle(muted)
                    Image(systemName: "chevron.right").font(.system(size: 12)).foregroundStyle(muted)
                }
                Text(route.title).font(.system(size: 14, weight: .bold)).lineLimit(1)
                }
            } else { logo(width < 320 ? 76 : (width < 410 || landscape ? 111 : 139)) }
            if !wide && !landscape && route == .home {
                classicLink
            }
            Spacer()
            if landscape {
                bottomBar.frame(width: min(425, width - 321))
                Spacer()
            }
            if wide || (width >= 630 && !landscape) {
                Button { go(.search) } label: {
                    HStack(spacing: 8) {
                        Image(systemName: "magnifyingglass")
                        Text("Buscar en el negocio").font(.system(size: 14))
                    }.foregroundStyle(muted).padding(.horizontal, 17).frame(height: 44).frost(22,dark)
                }.buttonStyle(.plain)
            } else { tool("magnifyingglass", "Buscar") { go(.search) } }
            tool(dark ? "sun.max" : "moon", dark ? "Modo claro" : "Modo oscuro") { withAnimation(motion) { dark.toggle() } }
            tool("arrow.clockwise", "Actualizar información") { openItem(18) }
        }
    }
}
