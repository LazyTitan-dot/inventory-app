import SwiftUIWeb

// Panels read the current authorized snapshot. Routes open the app's existing workflows.
extension DashboardView {
    private var panelRose: Color {
        dark ? Color(red: 1, green: 0.57, blue: 0.64) : Color(red: 0.72, green: 0.10, blue: 0.28)
    }

    private var panelRule: some View {
        Rectangle().fill(ink.opacity(dark ? 0.095 : 0.105)).frame(height: 1)
    }

    private var metricRule: some View {
        Rectangle().fill(ink.opacity(dark ? 0.11 : 0.12)).frame(width: 1, height: 70)
    }

    func daily(_ w: Double) -> some View {
        let wide = w >= 760
        let slot = wide ? (w - 3) / 4 : (w - 1) / 2
        return VStack(spacing: 0) {
            HStack(spacing: 0) {
                panelKPI(0, slot)
                metricRule
                panelKPI(1, slot)
                if wide {
                    metricRule
                    panelKPI(2, slot)
                    metricRule
                    panelKPI(3, slot)
                }
            }
            if !wide {
                panelRule.padding(.horizontal, 16)
                HStack(spacing: 0) {
                    panelKPI(2, slot)
                    metricRule
                    panelKPI(3, slot)
                }
            }
        }.frame(width: w).surface(24, dark)
    }

    private func panelKPI(_ n: Int, _ width: Double) -> some View {
        let labels = ["Ventas de hoy", "Disponibles", "Por reponer", "Compras"]
        let figures = [Store.money(store.soldToday), String(store.units), String(store.restock), String(store.purchaseCount)]
        let sold = store.saleCount == 1 ? "1 venta" : "\(store.saleCount) ventas"
        let variants = store.variantCount == 1 ? "1 variante" : "\(store.variantCount) variantes"
        let soldOut = store.stockCounts.count == 3 ? "\(store.stockCounts[2]) sin stock" : "Stock bajo"
        let notes = [sold, variants, soldOut, "Por recibir"]
        let icons = ["chart.line.uptrend.xyaxis", "shippingbox", "exclamationmark.triangle", "cart"]
        let routes: [Route] = [.sales, .inventory, .priorities, .purchases]
        let tint = [ice, violet, amber, mint][n]
        let small = width < 168
        let inset = small ? 12.0 : (width < 230 ? 16.0 : 22.0)
        let size = small ? 20.0 : (width < 215 ? 23.0 : 28.0)
        let fit = (width - inset * 2) / (Double(figures[n].count) * 0.58)
        return Button { go(routes[n]) } label: {
            VStack(alignment: .leading, spacing: 5) {
                HStack(spacing: 6) {
                    if useDepth {
                        Jewel(route: routes[n], size: small ? 24 : (width < 208 ? 28 : 36))
                    } else {
                        Image(systemName: icons[n]).font(.system(size: small ? 14 : 16)).foregroundStyle(tint)
                    }
                    Text(labels[n]).font(.system(size: small ? 13 : 14, weight: .medium))
                        .foregroundStyle(muted).lineLimit(1).minimumScaleFactor(0.8)
                    Spacer()
                }
                Text(figures[n]).monospacedDigit().font(.system(size: max(12, min(fit, size)), weight: .bold))
                    .foregroundStyle(n == 2 && store.restock > 0 ? amber : ink)
                    .lineLimit(1).minimumScaleFactor(0.75)
                Text(notes[n]).font(.system(size: 13)).foregroundStyle(muted)
            }
            .padding(.horizontal, useDepth && width < 200 ? 10 : inset)
            .frame(width: width, height: width < 190 ? (useDepth ? 112 : 104) : (useDepth ? 130 : 118), alignment: .leading)
            .contentShape(Rectangle())
        }
        .buttonStyle(DepthPress(animated: depthMoves))
        .accessibilityIdentifier("today.\(n)")
    }

    func operations(_ w: Double) -> some View {
        let gap = w >= 760 ? 20.0 : 16.0
        let half = (w - gap) / 2
        return VStack(spacing: gap) {
            if w >= 760 {
                if store.showCosts {
                    HStack(alignment: .top, spacing: gap) {
                        panelHealth(half).frame(width: half)
                        panelMoney(half).frame(width: half)
                    }
                } else {
                    panelHealth(w)
                }
                HStack(alignment: .top, spacing: gap) {
                    panelPriorities.frame(width: half)
                    VStack(spacing: gap) {
                        panelDeliveries
                        panelShortcuts(half)
                    }.frame(width: half)
                }
                HStack(alignment: .top, spacing: gap) {
                    panelHistory(false).frame(width: half)
                    panelHistory(true).frame(width: half)
                }
            } else {
                panelHealth(w)
                if store.showCosts { panelMoney(w) }
                panelPriorities
                panelDeliveries
                panelShortcuts(w)
                panelHistory(false)
                panelHistory(true)
            }
        }
        .frame(width: w)
    }

    private func panelHeading(_ title: String, _ route: Route) -> some View {
        Button { go(route) } label: {
            HStack(spacing: 6) {
                Text(title).font(.system(size: 20, weight: .bold)).foregroundStyle(ink)
                Spacer()
                Image(systemName: "chevron.right").font(.system(size: 14)).foregroundStyle(muted)
            }
            .frame(maxWidth: .infinity).frame(height: 44)
        }.buttonStyle(TouchFeedback())
    }

    private func panelAction(_ label: String, _ route: Route, _ color: Color) -> some View {
        Button { go(route) } label: {
            HStack(spacing: 6) {
                Text(label).font(.system(size: 15, weight: .semibold))
                Image(systemName: "chevron.right").font(.system(size: 13))
            }
            .foregroundStyle(color)
            .frame(maxWidth: .infinity).frame(height: 44)
            .background(color.opacity(dark ? 0.105 : 0.075), in: Capsule())
        }.buttonStyle(TouchFeedback())
    }

    private func panelHealth(_ width: Double) -> some View {
        let counts = store.stockCounts
        return VStack(spacing: 14) {
            panelHeading("Estado de existencias", .inventory)
            if counts.count == 3 && store.variantCount > 0 {
                StockBreakdown(counts: counts, colors: [ice, amber, panelRose],
                               width: width, dark: dark, depth: useDepth, still: quietMotion,
                               ink: ink, muted: muted, open: go)
            } else {
                Text(store.variantCount == 0 ? "Aún no hay variantes activas." : "Desglose de existencias no disponible.")
                    .font(.system(size: 15)).foregroundStyle(muted).frame(minHeight: 80)
            }
            panelAction("Ver inventario", .inventory, ice)
        }
        .padding(.horizontal, width < 350 ? 16 : 20).padding(.top, 12).padding(.bottom, 20).surface(24, dark)
    }

    private func panelValue(_ label: String, _ amount: Double, _ color: Color, _ small: Bool) -> some View {
        HStack(spacing: 4) {
            Text(label).font(.system(size: small ? 13 : 15)).foregroundStyle(muted).lineLimit(2)
            Spacer()
            Text(Store.money(amount)).monospacedDigit().font(.system(size: small ? 15 : 18, weight: .semibold))
                .foregroundStyle(color).lineLimit(1).minimumScaleFactor(0.75)
        }.frame(height: 48)
    }

    private func panelMoney(_ width: Double) -> some View {
        let small = width < 350
        return VStack(alignment: .leading, spacing: 14) {
            panelHeading("Valor del inventario", .finance)
            VStack(spacing: 0) {
                panelValue(store.hasPendingCosts ? "Costo parcial" : "Costo actual", store.value, ink, small)
                panelRule
                panelValue("Ingreso potencial", store.revenue, ink, small)
                panelRule
                panelValue("Ganancia potencial", store.profit, store.profit < 0 ? panelRose : mint, small)
            }
            Text(store.hasPendingCosts
                 ? "El precio final incluye ITBIS. El costo y la ganancia excluyen las unidades con costo pendiente."
                 : "Estimaciones al precio final con ITBIS. La ganancia potencial solo incluye unidades con precio.")
                .font(.system(size: 13)).foregroundStyle(muted)
                .frame(minHeight: 44, alignment: .leading)
        }
        .padding(.horizontal, small ? 16 : 20).padding(.top, 12).padding(.bottom, 20).surface(24, dark)
    }

    private func panelTaskRow(_ task: Ticket) -> some View {
        Button { openItem(task.action) } label: {
            HStack(spacing: 12) {
                Image(systemName: "exclamationmark.triangle").font(.system(size: 17))
                    .foregroundStyle(amber).frame(width: 36, height: 36)
                    .background(amber.opacity(0.14), in: Circle())
                VStack(alignment: .leading, spacing: 3) {
                    Text(task.title).font(.system(size: 15, weight: .semibold)).foregroundStyle(ink).lineLimit(2)
                    if !task.note.isEmpty {
                        Text(task.note).font(.system(size: 13)).foregroundStyle(muted).lineLimit(2)
                    }
                    if !task.value.isEmpty {
                        Text(task.value).font(.system(size: 13, weight: .medium)).foregroundStyle(amber).lineLimit(2)
                    }
                }
                Spacer()
                Image(systemName: "chevron.right").font(.system(size: 13)).foregroundStyle(muted)
            }
            .frame(maxWidth: .infinity).padding(.vertical, 5).frame(minHeight: 68)
        }.buttonStyle(TouchFeedback())
    }

    private func taskList(expanded: Bool) -> some View {
        let tasks = store.tasks
        let limit = expanded ? tasks.count : min(6, tasks.count)
        return VStack(alignment: .leading, spacing: 0) {
            if !expanded {
                panelHeading("Prioridades operativas", .priorities).padding(.bottom, 6)
            }
            if tasks.isEmpty {
                Text("Todo al día").foregroundStyle(mint).padding(.vertical, 14)
            } else {
                ForEach(0..<limit) { i in
                    if i > 0 { panelRule.padding(.leading, 48) }
                    panelTaskRow(tasks[i])
                }
                if !expanded && tasks.count > limit {
                    panelAction("Ver las \(tasks.count) prioridades", .priorities, ice).padding(.top, 10)
                }
            }
            if store.restock > 0 { panelAction("Preparar reposición", .newBuy, ice).padding(.top, 14) }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 20).padding(.top, 12).padding(.bottom, 20).surface(24, dark)
    }

    private var panelPriorities: some View { taskList(expanded: false) }

    func allPriorities(_ width: Double) -> some View {
        taskList(expanded: true).frame(width: width)
    }

    private var panelDeliveries: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                Text("Entregas por atender").font(.system(size: 20, weight: .bold)).foregroundStyle(ink)
                Spacer()
                if useDepth { Jewel(route: .deliveries, size: 39) }
                else { Image(systemName: "truck.box").font(.system(size: 22)).foregroundStyle(mint) }
            }
            HStack(spacing: 12) {
                Text("\(store.deliveryCount)").monospacedDigit().font(.system(size: 40, weight: .bold)).foregroundStyle(mint)
                VStack(alignment: .leading, spacing: 2) {
                    Text(store.deliveryCount == 1 ? "Pendiente" : "Pendientes")
                        .font(.system(size: 15, weight: .semibold)).foregroundStyle(ink)
                    Text("Para hoy o anteriores").font(.system(size: 13)).foregroundStyle(muted)
                }
                Spacer()
            }
            .frame(minHeight: 72)
            panelAction("Gestionar entregas", .deliveries, mint)
        }
        .padding(20).surface(24, dark)
    }

    private func panelShortcut(_ icon: String, _ label: String, _ route: Route, _ tint: Color, _ width: Double) -> some View {
        Button { go(route) } label: {
            VStack(spacing: 9) {
                if useDepth { Jewel(route: route, size: 41) }
                else { Image(systemName: icon).font(.system(size: 23)).foregroundStyle(tint) }
                Text(label).font(.system(size: 14, weight: .semibold)).foregroundStyle(ink)
            }
            .frame(width: width, height: 94)
            .background(tint.opacity(dark ? 0.085 : 0.065), in: RoundedRectangle(cornerRadius: 17))
        }.buttonStyle(DepthPress(animated:depthMoves))
    }

    private func panelShortcuts(_ w: Double) -> some View {
        let tile = (w - 52) / 2
        return VStack(alignment: .leading, spacing: 12) {
            Text("Accesos rápidos").font(.system(size: 20, weight: .bold)).foregroundStyle(ink)
            HStack(spacing: 12) {
                panelShortcut("bag", "Nueva venta", .newSale, ice, tile)
                panelShortcut("plus.circle", "Crear producto", .newProduct, violet, tile)
            }
            HStack(spacing: 12) {
                panelShortcut("cart", "Nueva compra", .newBuy, mint, tile)
                panelShortcut("magnifyingglass", "Buscar", .search, amber, tile)
            }
        }
        .padding(20).surface(24, dark)
    }

    private func panelReceipt(_ t: Ticket, _ sale: Bool) -> some View {
        Button { openItem(t.action) } label: {
            HStack(spacing: 8) {
                VStack(alignment: .leading, spacing: 4) {
                    Text(t.title).font(.system(size: 15, weight: .semibold)).foregroundStyle(ink).lineLimit(2)
                    if !t.note.isEmpty {
                        Text(t.note).font(.system(size: 13)).foregroundStyle(muted).lineLimit(2)
                    }
                }
                Spacer()
                if !t.value.isEmpty {
                    Text(t.value).monospacedDigit().font(.system(size: 15, weight: .semibold))
                        .foregroundStyle(ink).lineLimit(1).minimumScaleFactor(0.75)
                }
                Image(systemName: "chevron.right").font(.system(size: 12)).foregroundStyle(muted)
            }
            .frame(maxWidth: .infinity).padding(.vertical, 6).frame(minHeight: sale ? 64 : 80)
        }.buttonStyle(TouchFeedback())
    }

    private func panelHistory(_ sales: Bool) -> some View {
        let items = sales ? store.sales : store.activity
        return VStack(alignment: .leading, spacing: 0) {
            panelHeading(sales ? "Ventas recientes" : "Actividad reciente", sales ? .sales : .activity)
            if items.isEmpty {
                Text("Sin movimientos").foregroundStyle(muted).padding(.vertical, 12)
            }
            ForEach(0..<min(items.count, sales ? 6 : 4)) { i in
                if i > 0 { panelRule }
                panelReceipt(items[i], sales)
            }
            panelAction(sales ? "Ver historial" : "Ver actividad", sales ? .sales : .activity, ice).padding(.top, 12)
        }
        .padding(.horizontal, 20).padding(.top, 12).padding(.bottom, 20).surface(24, dark)
    }
}
