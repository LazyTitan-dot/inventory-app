import SwiftUIWeb

enum Route: Hashable {
    case home, inventory, sales, purchases, deliveries, orders, priorities, reports, activity, finance
    case clients, vendors, more, settings, search, newSale, newBuy, newProduct, stockLow, stockOK, stockOut
    case product(Int), ticket, series, studio
    var title: String {
        switch self {
        case .home: return "Resumen"
        case .studio: return "Resumen clásico"
        case .inventory: return "Inventario"
        case .sales: return "Ventas"
        case .purchases: return "Compras"
        case .deliveries: return "Entregas"
        case .orders: return "Pedidos web"
        case .priorities: return "Prioridades"
        case .reports: return "Reportes"
        case .activity: return "Actividad"
        case .finance: return "Valor del inventario"
        case .clients: return "Clientes"
        case .vendors: return "Proveedores"
        case .more: return "Más"
        case .settings: return "Configuración"
        case .search: return "Buscar"
        case .newSale: return "Nueva venta"
        case .newBuy: return "Nueva compra"
        case .newProduct: return "Agregar producto"
        case .stockLow: return "Por reponer"
        case .stockOK: return "Con existencias"
        case .stockOut: return "Agotados"
        case .product: return "Producto"
        case .ticket: return "Detalle"
        case .series: return "Detalle diario"
        }
    }
    var icon: String {
        switch self {
        case .home: return "square.grid.2x2"
        case .studio: return "shippingbox"
        case .sales, .newSale: return "bag"
        case .purchases, .newBuy: return "cart"
        case .deliveries: return "truck.box"
        case .orders: return "globe"
        case .priorities: return "list.bullet"
        case .reports, .finance, .series: return "chart.bar"
        case .activity, .ticket: return "clock"
        case .clients: return "person.2"
        case .vendors: return "building.2"
        case .more: return "ellipsis"
        case .search: return "magnifyingglass"
        case .settings: return "gearshape"
        default: return "shippingbox"
        }
    }
}

extension View {
    func frost(_ radius: Double, _ dark: Bool) -> some View {
        self.glassEffect(.regular.tint(dark ? Color(red: 0.03, green: 0.13, blue: 0.26).opacity(0.36) : Color.white.opacity(0.55)),
                    in: RoundedRectangle(cornerRadius: radius))
            .shadow(color: Color.black.opacity(dark ? 0.11 : 0.055), radius: 14, x: 0, y: 7)
    }
}

struct DashboardView: View {
    @Environment(\.accessibilityReduceMotion) var reducedBySystem
    @AppStorage("spatial-live-reduce-motion") var preferLessMotion = false
    @AppStorage("spatial-live-spatial-dashboard") var useDepth = true
    @State var columns = [true, false, true]
    @State var navigationBeat = 0
    @State var metricBeat = 0
    @Namespace var navigationTab
    @Namespace var metricTab
    @Namespace var periodTab
    let store = Store.current
    @State var section: Department = .sales
    @State var days = 7
    @State var selected = 6
    @State var detail = false
    @State private var dayFocus = ChartFocus()
    @State var dark = Store.current.dark
    @AppStorage("spatial-live-compact-nav") var sidebarCollapsed = false
    @AppStorage("spatial-live-keep-nav-icons") var keepNavIcons = false
    @State var trail: [Route] = []
    var route: Route { trail.last ?? .home }
    var ink: Color { dark ? .white : Color(red: 0.035, green: 0.1, blue: 0.21) }
    var muted: Color { dark ? Color(red: 0.69, green: 0.77, blue: 0.86) : Color(red: 0.22, green: 0.32, blue: 0.43) }
    var ice: Color { dark ? Color(red: 0.31, green: 0.88, blue: 1) : Color(red: 0, green: 0.35, blue: 0.52) }
    var mint: Color { dark ? Color(red: 0.38, green: 0.98, blue: 0.76) : Color(red: 0, green: 0.4, blue: 0.31) }
    var amber: Color { dark ? Color(red: 1, green: 0.77, blue: 0.43) : Color(red: 0.54, green: 0.26, blue: 0.02) }
    var violet: Color { dark ? Color(red: 0.79, green: 0.72, blue: 1) : Color(red: 0.36, green: 0.2, blue: 0.66) }
    var accent: Color { tone(section) }
    var motion: Animation? { quietMotion ? nil : .spring(duration: 0.32, bounce: 0.09) }
    var screenMotion: Animation? { quietMotion ? nil : .easeInOut(duration: useDepth ? 0.29 : 0.20) }
    func tone(_ item: Department) -> Color { item == .sales ? ice : (item == .stock ? violet : mint) }

    func go(_ target: Route) {
        dayFocus = ChartFocus()
        switch target {
        case .home, .series, .priorities, .settings, .more:
            withAnimation(screenMotion) {
                navigationBeat += 1
                trail = target == .home ? [] : [target]
            }
        case .studio: openItem(0)
        case .inventory, .product: openItem(1)
        case .sales, .ticket: openItem(2)
        case .purchases: openItem(3)
        case .deliveries: openItem(4)
        case .orders: openItem(5)
        case .reports, .finance: openItem(6)
        case .activity: if store.canAudit { openItem(7) }
        case .clients: openItem(8)
        case .vendors: openItem(9)
        case .search: openItem(11)
        case .newSale: if store.canSell { openItem(12) }
        case .newBuy: if store.canBuy { openItem(13) }
        case .newProduct: if store.canManage { openItem(14) }
        case .stockLow: openItem(15)
        case .stockOK: openItem(16)
        case .stockOut: openItem(17)
        }
    }

    func jump(_ target: Route) { go(target) }
    var entries: Series { store.record(section, days: days) }
    private var pointCount: Int { entries.amounts.count }

    var body: some View {
        GeometryReader { geometry in
            shell(width: geometry.size.width, height: geometry.size.height)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .foregroundStyle(ink)
        .background(RadialGradient(colors: [
            accent.opacity(dark ? 0.195 : 0.12), accent.opacity(0)
        ], center: UnitPoint(x: 0.88, y: 0.02), startRadius: 0, endRadius: 590), ignoresSafeAreaEdges: .all)
        .background(LinearGradient(colors: dark ? [
            Color(red: 0.027, green: 0.052, blue: 0.102),
            Color(red: 0.042, green: 0.119, blue: 0.225),
            Color(red: 0.026, green: 0.054, blue: 0.108)
        ] : [
            Color(red: 0.96, green: 0.99, blue: 1), Color(red: 0.913, green: 0.944, blue: 0.985),
            Color(red: 0.925, green: 0.93, blue: 0.974)
        ], startPoint: .topLeading, endPoint: .bottomTrailing), ignoresSafeAreaEdges: .all)
        .preferredColorScheme(dark ? .dark : .light)
        .navigationTitle("S-Mart Living · " + route.title)
    }

    private func shell(width: Double, height: Double) -> some View {
        let desk = width >= 1040
        let edge = desk ? 24.0 : (width < 365 ? 12.0 : 16.0)
        let sidebarWidth = desk ? (sidebarCollapsed ? (keepNavIcons ? 88.0 : 0.0) : 249.0) : 0.0
        let contentWidth = width - sidebarWidth
        let maxContentWidth = desk ? 1240 + (249 - sidebarWidth) : 1240
        let w = min(max(262, contentWidth - edge * 2), maxContentWidth)
        let h = max(260, height)
        let landscape = !desk && w >= 655 && h <= 500
        return HStack(alignment: .top, spacing: 0) {
            if desk && sidebarWidth > 0 {
                if sidebarCollapsed {
                    iconSidebar(height: h).frame(width: sidebarWidth, height: h)
                } else {
                    sidebar(height: h).frame(width: sidebarWidth, height: h)
                }
            }
            VStack(spacing: 0) {
                toolbar(desk, width: w, landscape: landscape)
                    .frame(width: w)
                    .frame(height: desk ? 76 : 64)
                ScrollView {
                    VStack(spacing: 14) {
                        if route == .home { home(w, height: h) }
                        else { destination(w) }
                    }
                    .frame(width: w)
                    .padding(.top, 5)
                    .padding(.bottom, 32)
                    .frame(maxWidth: .infinity)
                }
                .frame(height: max(100, h - (desk ? 76 : (landscape ? 68 : 142))))
                .id(route)
                .transition(hinge(6, horizontal: true))
                if !desk && !landscape { bottomBar.frame(width: min(w, 540)).frame(height: 74) }
            }
            .frame(width: max(270, contentWidth), height: h)
        }
        .frame(width: width, height: height)
        // During the slide, the outgoing sidebar and the wider content briefly coexist.
        .clipped()
    }

    private func home(_ w: Double, height: Double) -> some View {
        let wide = w >= 765
        let gutter = wide ? 20.0 : 16.0
        let right = max(300, w * 0.345)
        let chartWidth = wide ? w - right - gutter : w
        let plot = wide ? (height < 500 ? 124.0 : (useDepth ? 202.0 : 180.0)) : min(174.0, max(106.0, height * (useDepth ? 0.184 : 0.17)))
        return VStack(spacing: gutter) {
            heading(w)
            if wide {
                HStack(alignment: .top, spacing: gutter) {
                    hero(plot, chartWidth).frame(width: chartWidth)
                    recent(5, width: right, target: plot + (chartWidth < 505 ? 283 : 303)).frame(width: right)
                }
            } else {
                hero(plot, chartWidth)
                shortcutRow(w)
            }
            daily(w)
            if !wide { recent(3, width: w, target: 280) }
            operations(w)
        }
    }

    private func hero(_ plot: Double, _ width: Double) -> some View {
        let pad = width < 365 ? 16.0 : (width < 505 ? 20.0 : 24.0)
        let glow: Color
        switch section {
        case .sales: glow = Color(red: 0.038, green: 0.237, blue: 0.329)
        case .stock: glow = Color(red: 0.181, green: 0.152, blue: 0.344)
        case .deliveries: glow = Color(red: 0.038, green: 0.247, blue: 0.243)
        }
        let colors = dark ? [glow, sheet] : [Color(red: 0.926, green: 0.97, blue: 1), Color.white]
        return VStack(spacing: 0) {
            HStack(spacing: width < 380 ? 3 : 5) {
                if useDepth {
                    titleJewel(displayRoute(section),size:width < 335 ? 28 : (width < 490 ? 35 : 42),metric:true)
                } else {
                    Image(systemName: section.symbol).font(.system(size: width < 335 ? 16 : 19, weight: .semibold))
                }
                Text(section.title).font(.system(size: width < 335 ? 15 : 18, weight: .semibold)).lineLimit(1)
                    .frame(width:width < 335 ? 80 : 102,alignment:.leading)
                Spacer()
                periodPicker(width)
            }.foregroundStyle(accent)
            if detail { inspector(plot, width) } else { overview(plot, width) }
            dock(width).padding(.top, width < 380 ? 13 : 17)
        }
        .padding(.horizontal, pad).padding(.top, width < 380 ? 12 : 17).padding(.bottom, pad - 2)
        .background(RadialGradient(colors: colors, center: UnitPoint(x: 0.94, y: 0.32),
                                   startRadius: 0, endRadius: width * 0.86),
                    in: RoundedRectangle(cornerRadius: 27))
        .padding(1)
        .background(ink.opacity(dark ? 0.085 : 0.045), in: RoundedRectangle(cornerRadius: 28))
        .shadow(color: Color.black.opacity(dark ? 0.16 : 0.04), radius: 16, x: 0, y: 6)
    }

    func periodPicker(_ width: Double) -> some View {
        HStack(spacing: 0) {
            period(7, width)
            period(30, width)
        }
        .background(alignment: .center) {
            Capsule().fill(dark ? Color.white.opacity(0.16) : Color.white)
                .shadow(color: Color.black.opacity(0.10), radius: 3, x: 0, y: 1)
                .matchedGeometryEffect(id: days, in: periodTab, isSource: false)
        }
        .padding(3).background(ink.opacity(0.075), in: Capsule())
    }

    private func period(_ length: Int, _ width: Double) -> some View {
        Button {
            withAnimation(motion) {
                dayFocus = ChartFocus()
                days = length
                selected = length - 1
                detail = false
            }
        } label: {
            Text("\(length) días").font(.system(size: width < 335 ? 12 : 14, weight: .semibold))
                .foregroundStyle(days == length ? ink : muted)
                .frame(width: width < 335 ? 55 : 65, height: 44)
        }
        .buttonStyle(.plain)
        .matchedGeometryEffect(id: length, in: periodTab)
        .accessibilityIdentifier("period.\(length)")
    }

    func page(_ target: Department) {
        withAnimation(motion) {
            if !detail || section != target { metricBeat += 1 }
            dayFocus = ChartFocus()
            section = target
            selected = pointCount - 1
            detail = false
        }
    }
    func inspect(_ index: Int) {
        withAnimation(motion) {
            dayFocus = ChartFocus()
            selected = index
            detail = true
        }
    }
    func labelFor(_ type: Department, value: Double) -> String {
        type == .sales ? Store.money(value) : String(Int64(value)) + (type == .stock ? (value == 1 ? " ud." : " uds.") : "")
    }
    private var difference: String {
        let delta = store.change(section, days: days)
        let amount = Int64(abs(delta) * 10 + 0.5)
        return (delta < 0 ? "−" : "+") + "\(amount / 10).\(amount % 10) %"
    }

    private func overview(_ chartHeight: Double, _ width: Double) -> some View {
        let active = activeDay
        let total = store.total(section,days: days)
        let value = labelFor(section, value: total)
        let size = width < 335 ? 30.0 : (width < 505 ? 36.0 : 46.0)
        let up = store.change(section,days:days) >= 0
        let indicator = section == .stock ? accent : (up ? mint : amber)
        return VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 4) {
              Button { inspect(pointCount - 1) } label: {
                HStack(spacing: 4) {
                    Text(value).tracking(-1.2).font(.system(size: value.count > 11 ? size - 6 : size, weight: .bold))
                        .monospacedDigit().lineLimit(1).minimumScaleFactor(0.60).foregroundStyle(ink)
                        .contentTransition(.numericText(value: Double(total)))
                        .animation(motion, value: total)
                    if !useDepth { Spacer() }
                    Image(systemName: "chevron.right").font(.system(size: 16,weight: .semibold)).foregroundStyle(muted)
                    if useDepth { Spacer() }
                }.frame(maxWidth: .infinity).frame(minHeight: 44)
            }.buttonStyle(.plain).accessibilityLabel("Ver detalle de " + section.title + " · " + value)
              if useDepth {
                  let bar = columns[section.rawValue]
                  Button {
                      withAnimation(motion) { columns[section.rawValue].toggle() }
                  } label: {
                      Image(systemName: bar ? "chart.line.uptrend.xyaxis" : "chart.bar")
                          .font(.system(size: 19, weight: .semibold)).foregroundStyle(accent)
                          .frame(width: 44,height:44).background(accent.opacity(0.11),in:Circle())
                  }.buttonStyle(DepthPress(animated:depthMoves))
                    .accessibilityLabel(bar ? "Ver curva" : "Ver barras").help(bar ? "Ver curva" : "Ver barras")
              }
            }
            // Use the comparison row for the readout so neither the plot nor
            // the underlying hit targets move while the pointer crosses days.
            GeometryReader { box in
                if let day = active {
                    dayReadout(day, width: box.size.width)
                } else if (entries.previous ?? 0) <= 0 {
                    Text(entries.previous == nil ? "Saldo confirmado · " + String(pointCount) + (pointCount == 1 ? " día" : " días") : "Período anterior · " + labelFor(section, value: entries.previous ?? 0))
                        .font(.system(size: 13)).foregroundStyle(muted).frame(height: 30)
                } else {
                    HStack(spacing: 8) {
                        Text(difference).font(.system(size: 13, weight: .semibold))
                            .monospacedDigit().foregroundStyle(indicator)
                            .padding(.horizontal, 9).padding(.vertical, 4)
                            .background(indicator.opacity(0.115), in: Capsule())
                        Text(section == .stock ? "desde hace \(days) días" : "vs. \(days) días anteriores")
                            .font(.system(size: width < 335 ? 12 : 14)).foregroundStyle(muted)
                    }.frame(height: 30)
                }
            }.frame(height: 30)
            GeometryReader { g in
                graph(active ?? pointCount - 1, chartHeight, inspecting: active != nil)
                    .contentShape(Rectangle())
                    .onContinuousHover { phase in hoverDay(phase, width: g.size.width) }
                    .gesture(DragGesture(minimumDistance: 0)
                        .onChanged { drag in
                            // A pinned chart can scrub horizontally. Unpinned
                            // swipes continue to switch between the three metrics.
                            if dayFocus.pinned != nil && abs(drag.translation.width) > max(5, abs(drag.translation.height)) {
                                previewDay(dayIndex(drag.location.x, width: g.size.width))
                            }
                        }
                        .onEnded { drag in
                            endChartGesture(drag, width: g.size.width)
                        })
            }.frame(height: chartHeight).padding(.top, 6)
            dates
        }
        .padding(.top, 6)
        .accessibilityIdentifier("summary.\(section.title)")
    }

    private var activeDay: Int? {
        guard let day = dayFocus.active, day >= 0, day < pointCount else { return nil }
        return day
    }

    private func axis(_ width: Double) -> PlotScale {
        if !useDepth { return PlotScale(flatWidth: width, count: pointCount) }
        return PlotScale(width: width, count: pointCount, columns: columns[section.rawValue])
    }

    private func dayIndex(_ x: Double, width: Double) -> Int { axis(width).nearest(x) }

    private func previewDay(_ day: Int?) {
        guard day != dayFocus.hovered else { return }
        dayFocus.hover(day)
    }

    private func hoverDay(_ phase: HoverPhase, width: Double) {
        switch phase {
        case .active(let point): previewDay(dayIndex(point.x, width: width))
        case .ended: previewDay(nil)
        }
    }

    private func endChartGesture(_ drag: DragGesture.Value, width: Double) {
        let dx = drag.translation.width, dy = abs(drag.translation.height)
        let day = dayIndex(drag.location.x, width: width)
        if abs(dx) <= 10 && dy <= 10 {
            dayFocus.select(day)
        } else if abs(dx) > dy && dayFocus.pinned != nil {
            dayFocus = ChartFocus(pinned: day)
        } else if abs(dx) > 35 && abs(dx) > dy {
            let next = (section.rawValue + (dx < 0 ? 1 : 2)) % 3
            page(Department(rawValue: next) ?? .sales)
        } else {
            previewDay(nil)
        }
    }

    private func dayReadout(_ day: Int, width: Double) -> some View {
        let amount = store.series(section, days: days)[day]
        let date = entries.dates[day]
        let value = section == .deliveries
            ? String(Int64(amount)) + (amount == 1 ? " entrega" : " entregas")
            : labelFor(section, value: amount)
        let pinned = dayFocus.pinned == day
        let labelWidth = min(width, max(141.0, 90 + 8.4 * Double(value.count)) + (pinned ? 23 : 0))
        let left = axis(width).captionOffset(day: day, width: width, labelWidth: labelWidth)
        let caption = HStack(spacing: 8) {
            Text(date).font(.system(size: 13, weight: .medium)).foregroundStyle(ink)
            Rectangle().fill(accent.opacity(0.42)).frame(width: 1, height: 13)
            Text(value).monospacedDigit().lineLimit(1).minimumScaleFactor(0.72)
                .font(.system(size: 14, weight: .bold)).foregroundStyle(accent)
            if pinned {
                Image(systemName: "xmark").font(.system(size: 11, weight: .semibold)).foregroundStyle(ink)
            }
        }
        .frame(width: labelWidth, height: 30)
        .background(accent.opacity(dark ? 0.15 : 0.09), in: Capsule())
        .overlay(Capsule().stroke(accent.opacity(dark ? 0.36 : 0.28), lineWidth: 1))
        let description = section.title + ", " + date + ", " + value
        return ZStack(alignment: .leading) {
            if pinned {
                Button { dayFocus = ChartFocus() } label: {
                    caption.frame(height: 44).contentShape(Rectangle())
                }.buttonStyle(.plain).hoverEffectDisabled()
                    .accessibilityLabel("Quitar selección, " + description)
            } else {
                caption.accessibilityLabel(description)
            }
        }
        .frame(width: labelWidth, height: 30)
        .offset(x: left)
    }

    private func seek(_ x: Double, width: Double) {
        let index = dayIndex(x, width: width)
        if selected != index { selected = index }
    }

    private func inspector(_ chartHeight: Double, _ width: Double) -> some View {
        let data = store.series(section, days: days)
        let day = activeDay ?? min(pointCount - 1, max(0, selected))
        let value = labelFor(section, value: data[day])
        return VStack(spacing: 6) {
            HStack {
                Text(value).tracking(-0.6)
                    .font(.system(size: width < 335 ? 23 : (width < 505 ? 29 : 37), weight: .bold))
                    .monospacedDigit().lineLimit(1).minimumScaleFactor(0.60).accessibilityIdentifier("detail.amount")
                Spacer()
                Button { page(section) } label: {
                    Text("Cerrar").font(.system(size: 15, weight: .semibold))
                        .foregroundStyle(accent).frame(height: 44)
                }.buttonStyle(TouchFeedback()).accessibilityIdentifier("detail.close")
            }
            GeometryReader { geometry in
                graph(day, chartHeight, inspecting: true)
                    .contentShape(Rectangle())
                    .onContinuousHover { phase in hoverDay(phase, width: geometry.size.width) }
                    .gesture(DragGesture(minimumDistance: 0).onChanged { value in
                        seek(value.location.x, width: geometry.size.width)
                    }.onEnded { value in
                        seek(value.location.x, width: geometry.size.width)
                    })
            }.frame(height: chartHeight).accessibilityIdentifier("detail.chart")
            HStack {
                Button { withAnimation(screenMotion) { selected = max(0, day - 1) } } label: {
                    Image(systemName: "chevron.left").frame(width: 44, height: 44).frost(22, dark)
                }.buttonStyle(TouchFeedback()).accessibilityLabel("Día anterior").disabled(day == 0)
                Spacer()
                Text(entries.dates[day]).font(.system(size: 17, weight: .semibold)).monospacedDigit()
                    .accessibilityIdentifier("detail.date")
                Spacer()
                Button { withAnimation(screenMotion) { selected = min(pointCount - 1, day + 1) } } label: {
                    Image(systemName: "chevron.right").frame(width: 44, height: 44).frost(22, dark)
                }.buttonStyle(TouchFeedback()).accessibilityLabel("Día siguiente").disabled(day == pointCount - 1)
            }
            Text(pointCount == 1 ? "Único saldo confirmado" : "Arrastra para cambiar de día").font(.system(size: 13)).foregroundStyle(muted)
        }.padding(.top, 6)
    }

    @ViewBuilder
    private func graph(_ index: Int, _ chartHeight: Double, inspecting: Bool) -> some View {
        if useDepth {
            let bar = columns[section.rawValue]
            SpatialChart(values: store.series(section, days: days), index: index, metric: section,
                         dark: dark, bars: bar, still: quietMotion || inspecting, inspecting: inspecting)
                .frame(height: chartHeight)
                .id(days * 10 + section.rawValue * 2 + (bar ? 1 : 0))
                .transition(hinge(27))
        } else {
            Trend(values: store.series(section, days: days), index: index, color: accent,
              reduced: quietMotion || inspecting, inspecting: inspecting)
            .frame(height: chartHeight)
            .id(days * 10 + section.rawValue)
            .transition(.opacity)
        }
    }
    private var dates: some View {
        HStack {
            Text(entries.dates[0])
            if pointCount > 2 {
                Spacer()
                Text(entries.dates[pointCount / 2])
            }
            if pointCount > 1 {
                Spacer()
                Text(entries.dates[pointCount - 1])
            }
        }.font(.system(size: 13)).foregroundStyle(muted)
    }

    private func dock(_ width: Double) -> some View {
        HStack(spacing: 0) {
            tab(.sales, width)
            tab(.stock, width)
            tab(.deliveries, width)
        }
        .background(alignment: .center) {
            Capsule().fill(dark ? accent.opacity(0.17) : Color.white)
                .shadow(color: Color.black.opacity(0.08), radius: 3, x: 0, y: 1)
                .matchedGeometryEffect(id: section.rawValue, in: metricTab, isSource: false)
        }
        .padding(4).background(ink.opacity(dark ? 0.045 : 0.066), in: Capsule())
    }
    private func tab(_ item: Department, _ width: Double) -> some View {
        Button { page(item) } label: {
            HStack(spacing: 6) {
                if width > 438 {
                    if useDepth { emblem(displayRoute(item),size:24,active:section == item,metric:true) }
                    else { Image(systemName: item.symbol).font(.system(size: 17)) }
                    Text(item.title).font(.system(size:15,weight:.semibold)).lineLimit(1)
                        .frame(width:item == .stock ? 85 : (item == .sales ? 55 : 72))
                } else {
                    Text(item.title).font(.system(size:width < 335 ? 13 : 14,weight:.semibold)).lineLimit(1)
                }
            }.frame(maxWidth: .infinity).frame(height: 44)
                .foregroundStyle(section == item ? tone(item) : muted)
        }.buttonStyle(DepthPress(animated: depthMoves)).frame(maxWidth: .infinity)
            .matchedGeometryEffect(id: item.rawValue, in: metricTab)
            .accessibilityLabel(item.title).accessibilityIdentifier("tab.\(item.rawValue)")
    }

    private func recent(_ requested: Int, width: Double, target: Double) -> some View {
        let count = min(requested, pointCount)
        let shown = store.series(section, days: days).suffix(count)
        let maxVal = max(1,shown.max() ?? 1)
        let height = count == 3 ? 58.0 : (target - 135) / Double(count)
        return VStack(spacing: 0) {
            HStack {
                Text("Últimos días").tracking(-0.45).font(.system(size: width < 340 ? 19 : 21, weight: .bold))
                Spacer()
                Text(section.title).font(.system(size: 14, weight: .medium)).foregroundStyle(accent)
            }.frame(height: 44)
            ForEach(0..<count) { n in
                recentRow(n, height, width, maxVal)
            }
            Rectangle().fill(hairline).frame(height: 1)
            HStack {
                Button { go(.series) } label: {
                    Text("Ver días").foregroundStyle(ice).font(.system(size: 15, weight: .semibold)).frame(height: 44)
                }.buttonStyle(TouchFeedback())
                Spacer()
                Button { go(.reports) } label: {
                    HStack(spacing: 4) {
                        Text("Reportes")
                        Image(systemName: "chevron.right").font(.system(size: 13))
                    }.foregroundStyle(ice).font(.system(size: 15, weight: .semibold)).frame(height: 44)
                }.buttonStyle(TouchFeedback())
            }.padding(.top, 8)
        }
        .padding(.horizontal, width < 335 ? 16 : 21).padding(.top, 17).padding(.bottom, 15)
        .surface(26, dark)
    }
    private func recentRow(_ offset: Int, _ height: Double, _ width: Double, _ maximum: Double) -> some View {
        let index = pointCount - offset - 1
        let series = entries.amounts
        let current = series[index]
        let prior = series[max(0,index - 1)]
        let fraction = max(0,min(1,current / maximum))
        let label = offset == 0 ? "Hoy" : (offset == 1 ? "Ayer" : entries.weekdays[index])
        let active = (activeDay ?? (detail ? selected : nil)) == index
        return Button { inspect(index) } label: {
            HStack(spacing: 8) {
                VStack(alignment: .leading, spacing: 3) {
                    Text(label).font(.system(size: 15, weight: .semibold)).foregroundStyle(active ? accent : ink)
                    Text(entries.dates[index]).font(.system(size: 13)).foregroundStyle(muted)
                }.frame(width: 70, alignment: .leading)
                if width > 309 {
                    GeometryReader { box in
                        ZStack(alignment: .leading) {
                            Capsule().fill(ink.opacity(0.075)).frame(width: box.size.width, height: 6)
                            Capsule().fill(accent.opacity(active || offset == 0 ? 0.96 : 0.60))
                                .frame(width: box.size.width * fraction, height: 6)
                                .animation(motion, value: current)
                        }
                    }.frame(height: 6)
                } else { Spacer() }
                HStack(spacing: 6) {
                    Text(labelFor(section,value:current)).font(.system(size: width < 340 ? 14 : 15, weight: .semibold))
                        .monospacedDigit().foregroundStyle(active ? accent : ink).lineLimit(1)
                    Image(systemName: "chevron.right").font(.system(size: 12)).foregroundStyle(muted)
                }.frame(minWidth: width < 340 ? 105 : 121, alignment: .trailing)
            }.frame(maxWidth: .infinity).frame(height: height)
                .background(accent.opacity(active ? 0.12 : 0),in: RoundedRectangle(cornerRadius: 14))
        }.buttonStyle(TouchFeedback())
            .accessibilityLabel(entries.dates[index] + " · " + labelFor(section,value:current) + (prior == current ? " · Sin cambio" : (prior < current ? " · Subió" : " · Bajó")))
            .accessibilityIdentifier("recent.\(offset)")
    }
}

private struct Trend: View {
    let values: [Double]
    let index: Int
    let color: Color
    let reduced: Bool
    let inspecting: Bool
    @State private var drawn = false
    private var progress: Double { reduced || drawn ? 1 : 0 }

    var body: some View {
        GeometryReader { proxy in
            plot(width: max(24, proxy.size.width), height: max(24, proxy.size.height))
        }
        .onAppear {
            guard !reduced && !drawn else { return }
            withAnimation(.easeOut(duration: 0.60)) { drawn = true }
        }
    }

    private func plot(width: Double, height: Double) -> some View {
        let low = values.min() ?? 0
        let span = Double(max(1, (values.max() ?? 1) - low))
        let axis = PlotScale(flatWidth: width, count: values.count)
        let points: [CGPoint] = values.indices.map { i in
            let x = axis.x(i)
            let y = height - 10 - Double(values[i] - low) * (height - 20) / span
            return CGPoint(x: x, y: y)
        }
        let focus = points[min(points.count - 1, max(0, index))]
        var line = Path()
        line.move(to: points[0])
        for i in 1..<points.count {
            let a = points[i - 1]
            let b = points[i]
            let mid = (a.x + b.x) / 2
            line.addCurve(to: b, control1: CGPoint(x: mid, y: a.y), control2: CGPoint(x: mid, y: b.y))
        }
        var area = line
        area.addLine(to: CGPoint(x: width - 10, y: height))
        area.addLine(to: CGPoint(x: 10, y: height))
        area.closeSubpath()
        return ZStack(alignment: .topLeading) {
            Path { path in
                for y in [10.0, height / 2, height - 10] {
                    path.move(to: CGPoint(x: 10, y: y))
                    path.addLine(to: CGPoint(x: width - 10, y: y))
                }
            }
            .stroke(color.opacity(0.21), style: StrokeStyle(lineWidth: 1, dash: [3, 5]))
            Path { path in
                path.move(to: CGPoint(x: focus.x, y: 2))
                path.addLine(to: CGPoint(x: focus.x, y: height))
            }
            .stroke(color.opacity(inspecting ? 0.77 : 0.22), style: StrokeStyle(lineWidth: 1.3, dash: [4, 4]))
            if points.count > 1 { area.fill(LinearGradient(colors: [color.opacity(0.39), color.opacity(0.13), color.opacity(0.005)],
                                     startPoint: .top, endPoint: .bottom)).opacity(progress) }
            line.trim(from: 0, to: progress).stroke(color.opacity(0.10), style: StrokeStyle(lineWidth: 9, lineCap: .round, lineJoin: .round))
            line.trim(from: 0, to: progress).stroke(color, style: StrokeStyle(lineWidth: 2.8, lineCap: .round, lineJoin: .round))
            // Markers use the path's coordinates, even when the window is resized.
            Path(ellipseIn: CGRect(x: focus.x - 10, y: focus.y - 10, width: 20, height: 20))
                .fill(color.opacity(0.29)).opacity(progress)
            Path(ellipseIn: CGRect(x: focus.x - 5.5, y: focus.y - 5.5, width: 11, height: 11))
                .fill(color).opacity(progress)
            Path(ellipseIn: CGRect(x: focus.x - 3.5, y: focus.y - 3.5, width: 7, height: 7))
                .fill(Color.white).opacity(progress)
        }
        .frame(width: width, height: height)
    }
}
