import SwiftUIWeb

extension DashboardView {
    func destination(_ width: Double) -> some View {
        VStack(spacing: 14) {
            HStack(spacing: 12) {
                Button { go(.home) } label: {
                    Image(systemName: "chevron.left").frame(width: 44,height: 44).frost(22,dark)
                }.buttonStyle(TouchFeedback()).accessibilityLabel("Volver al resumen")
                Text(route.title).font(.system(size: 23,weight: .bold))
                Spacer()
            }
            if route == .series { dailyDetail }
            else if route == .priorities { allPriorities(width) }
            else if route == .settings { settingsPanel }
            else { moduleList }
        }
    }

    private func line(_ title: String, _ val: String, _ color: Color) -> some View {
        HStack(spacing: 8) {
            Text(title).font(.system(size: 14,weight: .medium)).foregroundStyle(muted)
            Spacer()
            Text(val).font(.system(size: 15,weight: .bold)).foregroundStyle(color)
        }.frame(minHeight: 39)
    }

    private func block(_ label: String, _ icon: String, _ task: @escaping @MainActor () -> Void) -> some View {
        Button(action: task) {
            HStack(spacing: 8) {
                Image(systemName: icon).font(.system(size: 16))
                Text(label).font(.system(size: 15,weight: .bold))
            }.frame(maxWidth:.infinity).frame(height: 48).foregroundStyle(ice)
             .background(ice.opacity(0.13), in: RoundedRectangle(cornerRadius: 17))
        }.buttonStyle(.plain).accessibilityLabel(label)
    }

    private func itemLink(_ title: String, _ hint: String, _ value: String, _ color: Color, _ task: @escaping @MainActor () -> Void) -> some View {
        Button(action: task) {
            HStack(spacing: 8) {
                VStack(alignment:.leading, spacing: 4) {
                    Text(title).font(.system(size: 15,weight: .semibold)).lineLimit(2)
                    if !hint.isEmpty { Text(hint).font(.system(size: 13)).foregroundStyle(muted).lineLimit(2) }
                }
                Spacer()
                if !value.isEmpty { Text(value).font(.system(size: 14,weight: .bold)).foregroundStyle(color) }
                Image(systemName: "chevron.right").font(.system(size: 14)).foregroundStyle(muted)
            }.padding(.vertical, 9).padding(.horizontal, 4).frame(minHeight: 48)
        }.buttonStyle(.plain)
    }

    private var moduleList: some View {
        VStack(spacing: 5) {
            ForEach(0..<modules.count) { index in
                let target = modules[index]
                Button { jump(target) } label: {
                    HStack(spacing: 12) {
                        emblem(target, size: 28, active: false)
                        Text(target.title).font(.system(size: 15, weight: .semibold))
                        Spacer()
                        Image(systemName: "chevron.right").foregroundStyle(muted)
                    }.frame(height: 45)
                }.buttonStyle(.plain)
            }
        }.padding(16).frost(22,dark)
    }
    private var settingsPanel: some View {
        VStack(spacing: 10) {
            line("Negocio","S-Mart Living",ink)
            line("Moneda","RD$ · DOP",ink)
            line("Panel","SwiftUIWeb",mint)
            block(dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro",dark ? "sun.max" : "moon") { dark.toggle() }
            VStack(alignment: .leading, spacing: 8) {
                Text("Al contraer la barra lateral en escritorio").font(.system(size: 14, weight: .semibold))
                HStack(spacing: 4) {
                    sidebarOption(false, "Ocultar todo")
                    sidebarOption(true, "Solo íconos")
                }.padding(4).background(ink.opacity(0.065), in: Capsule())
            }.padding(.vertical, 8)
            block(useDepth ? "Panel en 3D · Sí" : "Panel en 3D · No", useDepth ? "checkmark.circle" : "circle") { useDepth.toggle() }
            block(preferLessMotion ? "Movimiento reducido · Sí" : "Movimiento reducido · No", preferLessMotion ? "checkmark.circle" : "circle") { preferLessMotion.toggle() }
            block("Configuración del negocio","gearshape") { openItem(10) }
            block("Volver al resumen clásico","square.grid.2x2") { openItem(0) }
        }.padding(16).surface(23,dark)
    }

    private func sidebarOption(_ icons: Bool, _ title: String) -> some View {
        let active = keepNavIcons == icons
        return Button { withAnimation(motion) { keepNavIcons = icons } } label: {
            HStack(spacing: 4) {
                if active { Image(systemName: "checkmark").font(.system(size: 12)) }
                Text(title).font(.system(size: 13, weight: .semibold))
            }.frame(maxWidth: .infinity).frame(height: 44)
                .foregroundStyle(active ? ice : muted)
                .background(ice.opacity(active ? 0.16 : 0), in: Capsule())
        }.buttonStyle(.plain).frame(maxWidth: .infinity).accessibilityLabel(title)
    }
    private var dailyDetail: some View {
        let data = store.series(section, days: days)
        return VStack(spacing: 4) {
            line(section.title + " · " + String(data.count) + (data.count == 1 ? " día" : " días"), labelFor(section,value: store.total(section,days: days)),accent)
            ForEach(0..<data.count) { n in
                let i = data.count - 1 - n
                itemLink(entries.dates[i],"",labelFor(section,value:data[i]),accent) {
                    go(.home)
                    inspect(i)
                }
            }
        }.padding(16).surface(23,dark)
    }
}
